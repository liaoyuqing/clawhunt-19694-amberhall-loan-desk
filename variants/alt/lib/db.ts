import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

type DbGlobal = typeof globalThis & { __amberhallDb?: DatabaseSync };

export function databaseFile(): string {
  return process.env.AMBERHALL_DB || path.join(process.cwd(), 'data', 'amberhall.sqlite');
}

export function getDb(): DatabaseSync {
  const g = globalThis as DbGlobal;
  if (!g.__amberhallDb) {
    const file = databaseFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const db = new DatabaseSync(file);
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;');
    g.__amberhallDb = db;
  }
  return g.__amberhallDb;
}
