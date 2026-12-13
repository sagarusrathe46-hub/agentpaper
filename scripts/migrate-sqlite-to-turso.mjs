#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createClient } from '@libsql/client';
import { DEFAULT_SETTINGS_SQL, SCHEMA_DDL } from '../src/lib/schema.mjs';
import { createSqliteBackup } from './backup-sqlite.mjs';

const TABLES_IN_FK_ORDER = [
  'users',
  'sessions',
  'password_resets',
  'agents',
  'reviews',
  'tasks',
  'proposals',
  'inquiries',
  'saved_agents',
  'developer_subscriptions',
  'payment_requests',
  'featured_agents',
  'platform_payment_settings',
];

function parseArgs(argv) {
  const args = {
    source: path.join(process.cwd(), 'data', 'agentpaper.db'),
    dryRun: false,
    skipBackup: false,
  };
  for (const arg of argv.slice(2)) {
    if (arg === '--dry-run') args.dryRun = true;
    else if (arg === '--skip-backup') args.skipBackup = true;
    else if (arg.startsWith('--source=')) args.source = arg.slice('--source='.length);
  }
  return args;
}

export async function ensureTargetSchema(targetClient) {
  await targetClient.execute('PRAGMA foreign_keys = ON');
  await targetClient.executeMultiple(SCHEMA_DDL);

  const ensureCol = async (table, col, def) => {
    const info = await targetClient.execute(`PRAGMA table_info(${table})`);
    if (!info.rows.some((r) => r.name === col)) {
      await targetClient.executeMultiple(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  };
  await ensureCol('users', 'is_admin', 'INTEGER NOT NULL DEFAULT 0');
  await ensureCol('agents', 'promoted', 'INTEGER NOT NULL DEFAULT 0');
  await ensureCol('agents', 'views_count', 'INTEGER NOT NULL DEFAULT 0');

  await targetClient.execute({ sql: DEFAULT_SETTINGS_SQL, args: [new Date().toISOString()] });
  await targetClient.execute({
    sql: `INSERT OR IGNORE INTO schema_migrations (version, name, applied_at) VALUES (1, 'initial_agentpaper_monetization_libsql', ?)`,
    args: [new Date().toISOString()],
  });
}

/**
 * Safely backs up a SQLite file and idempotently migrates rows to a target libSQL/Turso database.
 * @param {{
 *   source?: string;
 *   targetUrl: string;
 *   targetAuthToken?: string;
 *   dryRun?: boolean;
 *   skipBackup?: boolean;
 *   backupDir?: string;
 * }} options
 */
export async function migrateSqliteToTarget({
  source = path.join(process.cwd(), 'data', 'agentpaper.db'),
  targetUrl,
  targetAuthToken,
  dryRun = false,
  skipBackup = false,
  backupDir,
}) {
  if (!targetUrl) {
    throw new Error('TURSO_DATABASE_URL is required.');
  }

  const target = createClient({ url: targetUrl, authToken: targetAuthToken || undefined });
  try {
    if (!fs.existsSync(source)) {
      if (!dryRun) {
        await ensureTargetSchema(target);
      } else {
        await target.execute('SELECT 1 AS ok');
      }
      return { sourceExists: false, backup: null, summary: [], integrity: {} };
    }

    let backup = null;
    if (!dryRun && !skipBackup) {
      backup = createSqliteBackup(source, backupDir);
    }

    if (!dryRun) {
      await ensureTargetSchema(target);
    }

    const srcDb = new DatabaseSync(source, { readOnly: true });
    try {
      const existingTables = new Set(
        srcDb
          .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
          .all()
          .map((r) => String(r.name))
      );

      const summary = [];
      for (const table of TABLES_IN_FK_ORDER) {
        if (!existingTables.has(table)) {
          summary.push({ table, sourceRows: 0, inserted: 0, skipped: true });
          continue;
        }

        const rows = srcDb.prepare(`SELECT * FROM ${table}`).all();
        if (rows.length === 0) {
          summary.push({ table, sourceRows: 0, inserted: 0, skipped: false });
          continue;
        }

        if (dryRun) {
          summary.push({ table, sourceRows: rows.length, inserted: 0, skipped: false });
          continue;
        }

        const columns = Object.keys(rows[0]);
        const placeholders = columns.map(() => '?').join(', ');
        const sql = `INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;

        let inserted = 0;
        const tx = await target.transaction('write');
        try {
          for (const row of rows) {
            const args = columns.map((col) => (row[col] === undefined ? null : row[col]));
            const res = await tx.execute({ sql, args });
            inserted += Number(res.rowsAffected ?? 0);
          }
          await tx.commit();
        } catch (err) {
          await tx.rollback();
          throw err;
        }

        summary.push({ table, sourceRows: rows.length, inserted, skipped: false });
      }

      const integrity = {};
      if (!dryRun) {
        for (const table of [
          'users',
          'agents',
          'tasks',
          'developer_subscriptions',
          'payment_requests',
          'featured_agents',
        ]) {
          const srcCount = existingTables.has(table)
            ? Number(srcDb.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get().c ?? 0)
            : 0;
          const dstRes = await target.execute(`SELECT COUNT(*) AS c FROM ${table}`);
          integrity[table] = {
            sourceCount: srcCount,
            targetCount: Number(dstRes.rows[0]?.c ?? 0),
          };
        }

        if (existingTables.has('payment_requests')) {
          const srcSum = Number(
            srcDb.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM payment_requests').get().s ?? 0
          );
          const dstSumRes = await target.execute(
            'SELECT COALESCE(SUM(amount), 0) AS s FROM payment_requests'
          );
          integrity.paymentAmountSumINR = {
            sourceSum: srcSum,
            targetSum: Number(dstSumRes.rows[0]?.s ?? 0),
          };
        }
      }

      return { sourceExists: true, backup, summary, integrity };
    } finally {
      srcDb.close();
    }
  } finally {
    target.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { source, dryRun, skipBackup } = parseArgs(process.argv);
  const targetUrl = process.env.TURSO_DATABASE_URL?.trim();
  const targetAuthToken = process.env.TURSO_AUTH_TOKEN?.trim();

  migrateSqliteToTarget({ source, targetUrl, targetAuthToken, dryRun, skipBackup })
    .then((result) => {
      if (result.backup) {
        console.log(`Pre-migration backup created: ${result.backup.destPath}`);
      }
      console.table(result.summary);
      if (!dryRun) {
        console.log('Integrity verification:', JSON.stringify(result.integrity, null, 2));
      }
    })
    .catch((err) => {
      console.error('Migration failed:', err.message);
      process.exit(1);
    });
}
