// 重建本地 SQLite 数据库：先建旧版结构 → 写入合成历史数据 → 再跑需求变更迁移。
// 顺序很重要：002 迁移负责把旧版单标本借展单回填成多行结构。
// 该脚本只在本地开发/演练环境使用，不访问任何外部服务。
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { institutions, specimens, legacyLoans, legacyEvents } from './seed-data.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, '..');
const dbFile = process.env.AMBERHALL_DB || path.join(appRoot, 'data', 'amberhall.sqlite');

fs.mkdirSync(path.dirname(dbFile), { recursive: true });
for (const suffix of ['', '-wal', '-shm']) {
  const target = dbFile + suffix;
  if (fs.existsSync(target)) fs.rmSync(target);
}

const db = new DatabaseSync(dbFile);
db.exec('PRAGMA foreign_keys = ON;');

const migrationsDir = path.join(appRoot, 'migrations');
const manifest = JSON.parse(fs.readFileSync(path.join(migrationsDir, 'manifest.json'), 'utf8'));

function applyMigration(name) {
  const sql = fs.readFileSync(path.join(migrationsDir, name), 'utf8');
  db.exec(sql);
  process.stdout.write('applied migration ' + name + '\n');
}

for (const name of manifest.preSeed) applyMigration(name);

const insertInstitution = db.prepare('INSERT INTO institutions (id, code, name) VALUES (?, ?, ?)');
for (const row of institutions) insertInstitution.run(row.id, row.code, row.name);

const insertSpecimen = db.prepare('INSERT INTO specimens (id, code, name, category, locality, collected_year, description) VALUES (?, ?, ?, ?, ?, ?, ?)');
for (const row of specimens) {
  insertSpecimen.run(row.id, row.code, row.name, row.category, row.locality, row.collectedYear, row.description);
}

const insertLoan = db.prepare(
  'INSERT INTO loans (id, code, institution_id, requester, purpose, specimen_id, outbound_at, due_at, status, reject_reason, shipped_at, returned_at, version, created_at) ' +
  'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)',
);
for (const row of legacyLoans) {
  insertLoan.run(row.id, row.code, row.institutionId, row.requester, row.purpose, row.specimenId, row.outboundAt, row.dueAt, row.status, row.rejectReason, row.shippedAt, row.returnedAt, row.createdAt);
}

const insertEvent = db.prepare('INSERT INTO events (loan_id, specimen_id, type, message, reason, condition, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
for (const row of legacyEvents) {
  insertEvent.run(row.loanId, row.specimenId, row.type, row.message, row.reason ?? null, row.condition ?? null, row.createdAt);
}

for (const name of manifest.postSeed) applyMigration(name);

db.close();
process.stdout.write('database rebuilt at ' + dbFile + '\n');
process.stdout.write('institutions=' + institutions.length + ' specimens=' + specimens.length + ' loans=' + legacyLoans.length + '\n');
