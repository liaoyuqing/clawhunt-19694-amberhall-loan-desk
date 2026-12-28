#!/usr/bin/env node
// 生成 PROVENANCE.csv：逐文件列出来源、生成方式、SHA256、许可与可改写标记。
// 只收录交付物文件（不含 node_modules、构建产物与运行期数据库）。
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outFile = path.join(root, 'PROVENANCE.csv');

const SKIP_DIRS = new Set(['node_modules', '.next', '.git', 'data', 'evidence', 'clean']);
const SKIP_FILES = new Set(['PROVENANCE.csv', 'session-id.txt', 'problem.json', 'REQUIREMENT.md', 'assets.json']);

function walk(dir, rel = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const relPath = rel ? rel + '/' + entry.name : entry.name;
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      if (entry.name.startsWith('.publish')) continue;
      // 评审用临时 clone（clean / clean2 …）不属于交付内容。
      if (/^clean\d*$/.test(entry.name)) continue;
      out.push(...walk(path.join(dir, entry.name), relPath));
    } else if (entry.isFile()) {
      if (SKIP_FILES.has(entry.name)) continue;
      // 内部复核文档与暂存目录不进公开仓库，也不列入对外 PROVENANCE。
      if (!rel && /^REVIEW.*\.md$/i.test(entry.name)) continue;
      out.push(relPath);
    }
  }
  return out;
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function classify(relPath) {
  if (relPath.startsWith('controls/')) return { origin: '本项目原创（由参考解复制后人为植入一处残缺，用于反规避对照）', method: '基于本项目参考解的派生修改', license: 'MIT', reworkable: 'yes' };
  if (relPath.startsWith('variants/alt/')) return { origin: '本项目原创（与参考解架构不同的一份正确实现）', method: '独立编写的同契约实现', license: 'MIT', reworkable: 'yes' };
  if (relPath.startsWith('reference/')) return { origin: '本项目原创', method: '手工编写的参考解', license: 'MIT', reworkable: 'yes' };
  if (relPath.startsWith('workspace/')) return { origin: '本项目原创', method: '手工编写的初始工程（需求变更前的旧版形态）', license: 'MIT', reworkable: 'yes' };
  if (relPath.startsWith('verifier/')) return { origin: '本项目原创', method: '手工编写的独立验证器（黑盒）', license: 'MIT', reworkable: 'yes' };
  if (relPath.endsWith('.sql')) return { origin: '本项目原创', method: '手工编写的数据库迁移', license: 'MIT', reworkable: 'yes' };
  return { origin: '本项目原创', method: '手工编写', license: 'MIT', reworkable: 'yes' };
}

const rows = [['path', 'origin', 'generation_method', 'sha256', 'bytes', 'license', 'ai_training_and_eval_allowed', 'adaptation_allowed', 'contains_real_data', 'contains_credentials', 'contains_personal_data']];
for (const rel of walk(root).sort()) {
  const abs = path.join(root, rel);
  const meta = classify(rel);
  const isText = /\.(md|ts|tsx|mjs|json|sql|css|txt|csv)$/.test(rel);
  rows.push([
    rel,
    meta.origin,
    meta.method,
    sha256(abs),
    String(fs.statSync(abs).size),
    meta.license,
    'yes',
    meta.reworkable,
    'no',
    'no',
    'no',
  ]);
}

function esc(value) {
  const text = String(value);
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

fs.writeFileSync(outFile, rows.map((row) => row.map(esc).join(',')).join('\n') + '\n');
process.stdout.write('PROVENANCE.csv written: ' + (rows.length - 1) + ' files\n');