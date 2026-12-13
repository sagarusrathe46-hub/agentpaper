import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Client, type InValue, type Transaction } from '@libsql/client';
import { DEFAULT_SETTINGS_SQL, SCHEMA_DDL } from './schema.mjs';

export interface DbExecutor {
  get<T = Record<string, unknown>>(sql: string, ...args: InValue[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, ...args: InValue[]): Promise<T[]>;
  run(
    sql: string,
    ...args: InValue[]
  ): Promise<{ rowsAffected: number; lastInsertRowid: bigint | undefined }>;
  exec(sql: string): Promise<void>;
}

export interface DbClient extends DbExecutor {
  raw: Client;
  transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
}

let rawClient: Client | null = null;
let wrappedClient: DbClient | null = null;
let currentTargetKey: string | null = null;
let initPromise: Promise<void> | null = null;

function resolveLibsqlConfig(): { url: string; authToken?: string; isLocalFile: boolean } {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (tursoUrl) {
    return {
      url: tursoUrl,
      authToken: tursoToken || undefined,
      isLocalFile: tursoUrl.startsWith('file:'),
    };
  }

  // Strictly prohibit ephemeral /tmp fallback in production or on Vercel
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    throw new Error(
      'TURSO_DATABASE_URL is required in production. Ephemeral /tmp SQLite storage is disabled to protect subscription, payment, and user data.'
    );
  }

  const localOverride = process.env.AGENTPAPER_DB_PATH?.trim();
  if (localOverride === ':memory:') {
    return { url: ':memory:', isLocalFile: false };
  }

  const filePath = localOverride || path.join(process.cwd(), 'data', 'agentpaper.db');
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const normalizedUrl = filePath.startsWith('file:') ? filePath : `file:${filePath}`;
  return { url: normalizedUrl, isLocalFile: true };
}

function makeExecutor(
  runner: Client | Transaction,
  serialize?: <R>(op: () => Promise<R>) => Promise<R>
): DbExecutor {
  const execOp = <R>(op: () => Promise<R>) => (serialize ? serialize(op) : op());

  return {
    async get<T = Record<string, unknown>>(
      sql: string,
      ...args: InValue[]
    ): Promise<T | undefined> {
      const res = await execOp(() => runner.execute({ sql, args }));
      return res.rows[0] as unknown as T | undefined;
    },
    async all<T = Record<string, unknown>>(sql: string, ...args: InValue[]): Promise<T[]> {
      const res = await execOp(() => runner.execute({ sql, args }));
      return res.rows as unknown as T[];
    },
    async run(sql: string, ...args: InValue[]) {
      const res = await execOp(() => runner.execute({ sql, args }));
      return {
        rowsAffected: res.rowsAffected,
        lastInsertRowid: res.lastInsertRowid,
      };
    },
    async exec(sql: string): Promise<void> {
      await execOp(() => runner.executeMultiple(sql));
    },
  };
}

export async function getDb(): Promise<DbClient> {
  const cfg = resolveLibsqlConfig();
  const targetKey = `${cfg.url}|${cfg.authToken ?? ''}`;

  if (wrappedClient && currentTargetKey === targetKey && initPromise) {
    await initPromise;
    return wrappedClient;
  }

  if (rawClient) {
    try {
      rawClient.close();
    } catch {
      // ignore close errors
    }
    rawClient = null;
    wrappedClient = null;
    initPromise = null;
  }

  const client = createClient({
    url: cfg.url,
    authToken: cfg.authToken,
  });

  // Serialize operations across single-connection transports (:memory: / local file)
  // so concurrent Promise.all queries never collide with an open write transaction.
  let queue: Promise<void> = Promise.resolve();
  const serialize = <R>(op: () => Promise<R>): Promise<R> => {
    const next = queue.then(op, op);
    queue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  };

  const base = makeExecutor(client, serialize);
  const db: DbClient = {
    ...base,
    raw: client,
    async transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      return serialize(async () => {
        const tx = await client.transaction('write');
        try {
          const result = await fn(makeExecutor(tx));
          await tx.commit();
          return result;
        } catch (err) {
          try {
            await tx.rollback();
          } catch {
            // ignore rollback error if already closed
          }
          throw err;
        }
      });
    },
  };

  rawClient = client;
  wrappedClient = db;
  currentTargetKey = targetKey;
  initPromise = initSchema(db, cfg.isLocalFile);
  await initPromise;
  return db;
}

export async function checkDbConnection(): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const db = await getDb();
    const row = await db.get<{ ok: number }>('SELECT 1 AS ok');
    return row?.ok === 1 ? { ok: true } : { ok: false, error: 'Unexpected probe result' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Database connection error' };
  }
}

export async function resetDbForTests(): Promise<void> {
  if (rawClient) {
    try {
      rawClient.close();
    } catch {
      // ignore
    }
  }
  rawClient = null;
  wrappedClient = null;
  currentTargetKey = null;
  initPromise = null;
}

async function ensureColumn(
  db: DbClient,
  table: string,
  column: string,
  definition: string
): Promise<void> {
  const cols = await db.all<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!cols.some((c) => c.name === column)) {
    await db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function initSchema(db: DbClient, isLocalFile: boolean): Promise<void> {
  await db.run('PRAGMA foreign_keys = ON');
  if (isLocalFile) {
    await db.run('PRAGMA journal_mode = WAL');
  }

  await db.exec(SCHEMA_DDL);

  // Safe non-destructive column upgrades for existing pre-monetization databases
  await ensureColumn(db, 'users', 'is_admin', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn(db, 'agents', 'promoted', 'INTEGER NOT NULL DEFAULT 0');
  await ensureColumn(db, 'agents', 'views_count', 'INTEGER NOT NULL DEFAULT 0');

  await db.run(DEFAULT_SETTINGS_SQL, new Date().toISOString());

  await db.run(
    `INSERT OR IGNORE INTO schema_migrations (version, name, applied_at)
     VALUES (1, 'initial_agentpaper_monetization_libsql', ?)`,
    new Date().toISOString()
  );
}
