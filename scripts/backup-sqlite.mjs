#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function createSqliteBackup(
  sourcePath = path.join(process.cwd(), 'data', 'agentpaper.db'),
  backupDir = path.join(process.cwd(), 'backups')
) {
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Source SQLite database not found at ${sourcePath}`);
  }
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const destPath = path.join(backupDir, `agentpaper-backup-${stamp}.db`);

  const db = new DatabaseSync(sourcePath, { readOnly: true });
  try {
    // Use SQLite VACUUM INTO for a consistent standalone snapshot without altering source
    const safeDest = destPath.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${safeDest}'`);
  } finally {
    db.close();
  }

  const sizeBytes = fs.statSync(destPath).size;
  return { sourcePath, destPath, sizeBytes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sourceArg = process.argv.find((a) => a.startsWith('--source='))?.slice('--source='.length);
  const res = createSqliteBackup(sourceArg || undefined);
  console.log(`Backup created: ${res.destPath} (${res.sizeBytes} bytes)`);
}
