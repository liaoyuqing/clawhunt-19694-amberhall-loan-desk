import type { DatabaseSync } from 'node:sqlite';
import { ApiError } from './errors';
import { isIsoDate, optionalExpectedVersion, positiveInt, requiredText } from './validation';

export type LineStatus = 'requested' | 'approved' | 'rejected' | 'shipped' | 'returned';
export type LoanStatus = 'submitted' | 'approved' | 'rejected' | 'partially_shipped' | 'shipped' | 'partially_returned' | 'completed';

export interface LoanLineView {
  id: number;
  lineNo: number;
  specimenId: number;
  specimenCode: string;
  specimenName: string;
  category: string;
  status: LineStatus;
  returnCondition: 'A' | 'B' | 'C' | null;
  shippedAt: string | null;
  returnedAt: string | null;
}

export interface LoanEventView {
  id: number;
  type: string;
  message: string;
  specimenCode: string | null;
  reason: string | null;
  condition: string | null;
  createdAt: string;
}

export interface LoanView {
  id: number;
  code: string;
  institutionId: number;
  institutionName: string;
  requester: string;
  purpose: string;
  outboundAt: string;
  dueAt: string;
  status: LoanStatus;
  version: number;
  rejectReason: string | null;
  createdAt: string;
  lines: LoanLineView[];
  events: LoanEventView[];
}

export interface SpecimenView {
  id: number;
  code: string;
  name: string;
  category: string;
  locality: string;
  collectedYear: number;
  description: string;
  onLoan: boolean;
  quarantined: boolean;
  quarantineReason: string | null;
  quarantineSince: string | null;
  quarantineReleasedAt: string | null;
}

export interface InstitutionView {
  id: number;
  code: string;
  name: string;
}

interface LoanRow {
  id: number;
  code: string;
  institution_id: number;
  institution_name: string;
  requester: string;
  purpose: string;
  outbound_at: string;
  due_at: string;
  reject_reason: string | null;
  version: number;
  created_at: string;
}

interface LineRow {
  id: number;
  loan_id: number;
  line_no: number;
  specimen_id: number;
  status: LineStatus;
  return_condition: 'A' | 'B' | 'C' | null;
  shipped_at: string | null;
  returned_at: string | null;
  created_at: string;
  specimen_code: string;
  specimen_name: string;
  category: string;
  quarantined_at: string | null;
  quarantine_released_at: string | null;
}

interface EventRow {
  id: number;
  type: string;
  message: string;
  specimen_code: string | null;
  reason: string | null;
  condition: string | null;
  created_at: string;
}

interface SpecimenRow {
  id: number;
  code: string;
  name: string;
  category: string;
  locality: string;
  collected_year: number;
  description: string;
  quarantined_at: string | null;
  quarantine_reason: string | null;
  quarantine_released_at: string | null;
  on_loan: number;
}

const LEGACY_CSV_COLUMNS = ['loanCode', 'institution', 'status', 'specimenCode', 'specimenName', 'category', 'outboundAt', 'dueAt', 'createdAt'];
export const CSV_COLUMNS = [...LEGACY_CSV_COLUMNS, 'lineNo', 'lineStatus', 'returnCondition'];

export function nowIso(): string {
  return new Date().toISOString();
}

export function deriveLoanStatus(statuses: LineStatus[]): LoanStatus {
  if (statuses.length === 0) return 'submitted';
  if (statuses.every((status) => status === 'returned')) return 'completed';
  if (statuses.some((status) => status === 'returned')) return 'partially_returned';
  if (statuses.every((status) => status === 'shipped')) return 'shipped';
  if (statuses.some((status) => status === 'shipped')) return 'partially_shipped';
  if (statuses.every((status) => status === 'approved')) return 'approved';
  if (statuses.every((status) => status === 'rejected')) return 'rejected';
  return 'submitted';
}

function withWriteTransaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // 事务已经结束时忽略回滚错误
    }
    throw error;
  }
}

function insertEvent(
  db: DatabaseSync,
  event: {
    loanId: number | null;
    specimenId: number | null;
    type: string;
    message: string;
    createdAt: string;
    reason?: string | null;
    condition?: string | null;
  },
): void {
  db.prepare('INSERT INTO events (loan_id, specimen_id, type, message, reason, condition, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(event.loanId, event.specimenId, event.type, event.message, event.reason ?? null, event.condition ?? null, event.createdAt);
}

function loadLoanRow(db: DatabaseSync, loanId: number): LoanRow {
  const row = db.prepare(
    'SELECT l.id, l.code, l.institution_id, i.name AS institution_name, l.requester, l.purpose, l.outbound_at, l.due_at, l.reject_reason, l.version, l.created_at ' +
    'FROM loans l JOIN institutions i ON i.id = l.institution_id WHERE l.id = ?',
  ).get(loanId) as unknown as LoanRow | undefined;
  if (!row) throw new ApiError(404, 'NOT_FOUND', '借展单不存在');
  return row;
}

function loadLines(db: DatabaseSync, loanId: number): LineRow[] {
  return db.prepare(
    'SELECT l.id, l.loan_id, l.line_no, l.specimen_id, l.status, l.return_condition, l.shipped_at, l.returned_at, l.created_at, ' +
    's.code AS specimen_code, s.name AS specimen_name, s.category, s.quarantined_at, s.quarantine_released_at ' +
    'FROM loan_lines l JOIN specimens s ON s.id = l.specimen_id WHERE l.loan_id = ? ORDER BY l.line_no',
  ).all(loanId) as unknown as LineRow[];
}

function mapEvent(row: EventRow): LoanEventView {
  return {
    id: row.id,
    type: row.type,
    message: row.message,
    specimenCode: row.specimen_code ?? null,
    reason: row.reason ?? null,
    condition: row.condition ?? null,
    createdAt: row.created_at,
  };
}

function loadEvents(db: DatabaseSync, loanId: number): LoanEventView[] {
  const rows = db.prepare(
    'SELECT e.id, e.type, e.message, s.code AS specimen_code, e.reason, e.condition, e.created_at ' +
    'FROM events e LEFT JOIN specimens s ON s.id = e.specimen_id WHERE e.loan_id = ? ORDER BY e.id',
  ).all(loanId) as unknown as EventRow[];
  return rows.map(mapEvent);
}

function loanView(db: DatabaseSync, row: LoanRow): LoanView {
  const lines = loadLines(db, row.id);
  return {
    id: row.id,
    code: row.code,
    institutionId: row.institution_id,
    institutionName: row.institution_name,
    requester: row.requester,
    purpose: row.purpose,
    outboundAt: row.outbound_at,
    dueAt: row.due_at,
    status: deriveLoanStatus(lines.map((line) => line.status)),
    version: row.version,
    rejectReason: row.reject_reason ?? null,
    createdAt: row.created_at,
    lines: lines.map((line) => ({
      id: line.id,
      lineNo: line.line_no,
      specimenId: line.specimen_id,
      specimenCode: line.specimen_code,
      specimenName: line.specimen_name,
      category: line.category,
      status: line.status,
      returnCondition: line.return_condition ?? null,
      shippedAt: line.shipped_at ?? null,
      returnedAt: line.returned_at ?? null,
    })),
    events: loadEvents(db, row.id),
  };
}

function nextLoanCode(db: DatabaseSync): string {
  const rows = db.prepare('SELECT code FROM loans').all() as unknown as { code: string }[];
  let max = 1000;
  for (const row of rows) {
    const match = /^AH-(\d+)$/.exec(row.code);
    if (match) max = Math.max(max, Number(match[1]));
  }
  return 'AH-' + String(max + 1);
}

function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function listInstitutions(db: DatabaseSync): InstitutionView[] {
  const rows = db.prepare('SELECT id, code, name FROM institutions ORDER BY id').all() as unknown as InstitutionView[];
  return plain(rows);
}

export function listLoans(db: DatabaseSync): LoanView[] {
  const rows = db.prepare(
    'SELECT l.id, l.code, l.institution_id, i.name AS institution_name, l.requester, l.purpose, l.outbound_at, l.due_at, l.reject_reason, l.version, l.created_at ' +
    'FROM loans l JOIN institutions i ON i.id = l.institution_id ORDER BY l.id',
  ).all() as unknown as LoanRow[];
  return plain(rows.map((row) => loanView(db, row)));
}

export function getLoan(db: DatabaseSync, loanId: number): LoanView {
  return plain(loanView(db, loadLoanRow(db, loanId)));
}

function mapSpecimen(row: SpecimenRow): SpecimenView {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    locality: row.locality,
    collectedYear: row.collected_year,
    description: row.description,
    onLoan: Number(row.on_loan) === 1,
    quarantined: row.quarantined_at !== null && row.quarantine_released_at === null,
    quarantineReason: row.quarantine_reason ?? null,
    quarantineSince: row.quarantined_at ?? null,
    quarantineReleasedAt: row.quarantine_released_at ?? null,
  };
}

const SPECIMEN_SELECT =
  'SELECT s.id, s.code, s.name, s.category, s.locality, s.collected_year, s.description, ' +
  's.quarantined_at, s.quarantine_reason, s.quarantine_released_at, ' +
  "CASE WHEN EXISTS (SELECT 1 FROM loan_lines l WHERE l.specimen_id = s.id AND l.status IN ('approved', 'shipped')) THEN 1 ELSE 0 END AS on_loan " +
  'FROM specimens s ';

export function listSpecimens(db: DatabaseSync, q = '', category = ''): SpecimenView[] {
  const like = '%' + q + '%';
  const rows = db.prepare(
    SPECIMEN_SELECT +
    "WHERE (? = '' OR s.code LIKE ? OR s.name LIKE ? OR s.locality LIKE ?) AND (? = '' OR s.category = ?) ORDER BY s.code",
  ).all(q, like, like, like, category, category) as unknown as SpecimenRow[];
  return plain(rows.map(mapSpecimen));
}

export function getSpecimen(db: DatabaseSync, specimenId: number): { specimen: SpecimenView; events: LoanEventView[] } {
  const row = db.prepare(SPECIMEN_SELECT + 'WHERE s.id = ?').get(specimenId) as unknown as SpecimenRow | undefined;
  if (!row) throw new ApiError(404, 'NOT_FOUND', '标本不存在');
  const events = db.prepare(
    'SELECT e.id, e.type, e.message, s.code AS specimen_code, e.reason, e.condition, e.created_at ' +
    'FROM events e LEFT JOIN specimens s ON s.id = e.specimen_id WHERE e.specimen_id = ? ORDER BY e.id',
  ).all(specimenId) as unknown as EventRow[];
  return plain({ specimen: mapSpecimen(row), events: events.map(mapEvent) });
}

export function createLoan(db: DatabaseSync, body: Record<string, unknown>): LoanView {
  const institutionId = positiveInt(body.institutionId, 'institutionId');
  const requester = requiredText(body.requester, 'requester', 80);
  const purpose = requiredText(body.purpose, 'purpose', 500);
  const outboundAt = body.outboundAt;
  const dueAt = body.dueAt;
  if (!isIsoDate(outboundAt)) throw new ApiError(400, 'VALIDATION', 'outboundAt 必须是 YYYY-MM-DD 日期');
  if (!isIsoDate(dueAt)) throw new ApiError(400, 'VALIDATION', 'dueAt 必须是 YYYY-MM-DD 日期');
  if (outboundAt > dueAt) throw new ApiError(400, 'VALIDATION', '借出日期不能晚于应还日期');
  if (body.specimenIds !== undefined && body.specimenId !== undefined) {
    throw new ApiError(400, 'VALIDATION', 'specimenId 与 specimenIds 不能同时提供');
  }
  let rawIds: unknown;
  if (body.specimenIds !== undefined) rawIds = body.specimenIds;
  else if (body.specimenId !== undefined) rawIds = [body.specimenId];
  else throw new ApiError(400, 'VALIDATION', '必须提供 specimenIds');
  if (!Array.isArray(rawIds)) throw new ApiError(400, 'VALIDATION', 'specimenIds 必须是数组');
  if (rawIds.length < 1 || rawIds.length > 6) throw new ApiError(400, 'VALIDATION', '一次申请必须包含 1 至 6 件标本');
  const specimenIds = rawIds.map((value) => positiveInt(value, 'specimenIds'));
  if (new Set(specimenIds).size !== specimenIds.length) throw new ApiError(400, 'VALIDATION', '同一借展单内不能重复选择标本');
  if (!db.prepare('SELECT id FROM institutions WHERE id = ?').get(institutionId)) {
    throw new ApiError(400, 'VALIDATION', '出借机构不存在');
  }
  for (const specimenId of specimenIds) {
    if (!db.prepare('SELECT id FROM specimens WHERE id = ?').get(specimenId)) {
      throw new ApiError(400, 'VALIDATION', '标本 ' + specimenId + ' 不存在');
    }
  }
  return withWriteTransaction(db, () => {
    const createdAt = nowIso();
    const code = nextLoanCode(db);
    const inserted = db.prepare(
      'INSERT INTO loans (code, institution_id, requester, purpose, outbound_at, due_at, version, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(code, institutionId, requester, purpose, outboundAt, dueAt, 1, createdAt);
    const loanId = Number(inserted.lastInsertRowid);
    const insertLine = db.prepare('INSERT INTO loan_lines (loan_id, line_no, specimen_id, status, return_condition, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    specimenIds.forEach((specimenId, index) => {
      insertLine.run(loanId, index + 1, specimenId, 'requested', null, createdAt);
    });
    insertEvent(db, { loanId, specimenId: null, type: 'created', message: '借展单创建，共 ' + specimenIds.length + ' 件标本', createdAt });
    return plain(loanView(db, loadLoanRow(db, loanId)));
  });
}

function collectApprovalBlockers(db: DatabaseSync, loan: LoanRow, lines: LineRow[]): string[] {
  // control/no-tx：本函数不再被 approveLoan 调用（区间复查被移除）。
  void db; void loan; void lines;
  const blockers: string[] = [];
  const overlapQuery = db.prepare(
    "SELECT ln.code AS code FROM loan_lines l JOIN loans ln ON ln.id = l.loan_id " +
    "WHERE l.specimen_id = ? AND l.loan_id <> ? AND l.status IN ('approved', 'shipped') " +
    'AND ln.outbound_at <= ? AND ln.due_at >= ? ORDER BY ln.code',
  );
  for (const line of lines) {
    if (line.category === 'holotype') blockers.push('HOLOTYPE:' + line.specimen_code);
    if (line.quarantined_at !== null && line.quarantine_released_at === null) blockers.push('QUARANTINE:' + line.specimen_code);
    const others = overlapQuery.all(line.specimen_id, loan.id, loan.due_at, loan.outbound_at) as unknown as { code: string }[];
    for (const other of others) blockers.push('OVERLAP:' + line.specimen_code + ':' + other.code);
  }
  return blockers;
}

export function approveLoan(db: DatabaseSync, loanId: number, body: Record<string, unknown>): LoanView {
  const expected = optionalExpectedVersion(body);
  // control/no-tx：先查后写，不用事务与写锁，也不复查同标本的占用区间。
  // 假设「之前查过就没别人占用」，并发批准同一标本时两笔都会成功。
  const loan = loadLoanRow(db, loanId);
  const lines = loadLines(db, loanId);
  if (expected !== null && expected !== loan.version) {
    throw new ApiError(409, 'VERSION_CONFLICT', '借展单已被修改，当前版本为 ' + loan.version);
  }
  if (!lines.every((line) => line.status === 'requested')) {
    throw new ApiError(409, 'INVALID_STATE', '只有待审核的借展单可以批准');
  }
  // control/no-tx：仍然检查标本自身的红线（holotype / 未解除隔离），
  // 但不复查「同标本在其它借展单上的占用区间」，也不放在事务里执行——
  // 依赖「之前查过就没有别人占用」的假设。并发批准同一标本时两笔都会成功。
  const blockers: string[] = [];
  for (const line of lines) {
    if (line.category === 'holotype') blockers.push('HOLOTYPE:' + line.specimen_code);
    if (line.quarantined_at !== null && line.quarantine_released_at === null) blockers.push('QUARANTINE:' + line.specimen_code);
  }
  if (blockers.length > 0) {
    throw new ApiError(409, 'APPROVAL_BLOCKED', '借展单不满足批准条件，未做任何修改', blockers);
  }
  const now = nowIso();
  db.prepare("UPDATE loan_lines SET status = 'approved' WHERE loan_id = ?").run(loanId);
  db.prepare('UPDATE loans SET version = version + 1 WHERE id = ?').run(loanId);
  insertEvent(db, { loanId, specimenId: null, type: 'approved', message: '借展单批准，共 ' + lines.length + ' 件标本', createdAt: now });
  return plain(loanView(db, loadLoanRow(db, loanId)));
}

export function rejectLoan(db: DatabaseSync, loanId: number, body: Record<string, unknown>): LoanView {
  const reason = requiredText(body.reason, 'reason', 500);
  const expected = optionalExpectedVersion(body);
  return withWriteTransaction(db, () => {
    const loan = loadLoanRow(db, loanId);
    const lines = loadLines(db, loanId);
    if (expected !== null && expected !== loan.version) {
      throw new ApiError(409, 'VERSION_CONFLICT', '借展单已被修改，当前版本为 ' + loan.version);
    }
    if (!lines.every((line) => line.status === 'requested')) {
      throw new ApiError(409, 'INVALID_STATE', '只有待审核的借展单可以驳回');
    }
    const now = nowIso();
    db.prepare("UPDATE loan_lines SET status = 'rejected' WHERE loan_id = ?").run(loanId);
    db.prepare('UPDATE loans SET reject_reason = ?, version = version + 1 WHERE id = ?').run(reason, loanId);
    insertEvent(db, { loanId, specimenId: null, type: 'rejected', message: '借展单驳回', createdAt: now, reason });
    return plain(loanView(db, loadLoanRow(db, loanId)));
  });
}

export function shipLine(db: DatabaseSync, loanId: number, body: Record<string, unknown>): LoanView {
  const specimenId = positiveInt(body.specimenId, 'specimenId');
  const expected = optionalExpectedVersion(body);
  return withWriteTransaction(db, () => {
    const loan = loadLoanRow(db, loanId);
    if (expected !== null && expected !== loan.version) {
      throw new ApiError(409, 'VERSION_CONFLICT', '借展单已被修改，当前版本为 ' + loan.version);
    }
    const lines = loadLines(db, loanId);
    const line = lines.find((item) => item.specimen_id === specimenId);
    if (!line) throw new ApiError(404, 'NOT_FOUND', '借展单中没有该标本');
    if (line.status !== 'approved') {
      throw new ApiError(409, 'INVALID_LINE_STATE', '标本 ' + line.specimen_code + ' 当前状态为 ' + line.status + '，不能交运');
    }
    const now = nowIso();
    db.prepare("UPDATE loan_lines SET status = 'shipped', shipped_at = ? WHERE id = ?").run(now, line.id);
    db.prepare('UPDATE loans SET version = version + 1 WHERE id = ?').run(loanId);
    insertEvent(db, { loanId, specimenId, type: 'line_shipped', message: '标本 ' + line.specimen_code + ' 已交运', createdAt: now });
    return plain(loanView(db, loadLoanRow(db, loanId)));
  });
}

export function returnLine(db: DatabaseSync, loanId: number, body: Record<string, unknown>): LoanView {
  const specimenId = positiveInt(body.specimenId, 'specimenId');
  const condition = body.condition;
  if (condition !== 'A' && condition !== 'B' && condition !== 'C') {
    throw new ApiError(400, 'VALIDATION', 'condition 必须是 A、B 或 C');
  }
  const expected = optionalExpectedVersion(body);
  return withWriteTransaction(db, () => {
    const loan = loadLoanRow(db, loanId);
    if (expected !== null && expected !== loan.version) {
      throw new ApiError(409, 'VERSION_CONFLICT', '借展单已被修改，当前版本为 ' + loan.version);
    }
    const lines = loadLines(db, loanId);
    const line = lines.find((item) => item.specimen_id === specimenId);
    if (!line) throw new ApiError(404, 'NOT_FOUND', '借展单中没有该标本');
    if (line.status !== 'shipped') {
      throw new ApiError(409, 'INVALID_LINE_STATE', '标本 ' + line.specimen_code + ' 当前状态为 ' + line.status + '，不能归还');
    }
    const now = nowIso();
    db.prepare("UPDATE loan_lines SET status = 'returned', return_condition = ?, returned_at = ? WHERE id = ?").run(condition, now, line.id);
    if (condition === 'C') {
      const specimen = db.prepare('SELECT quarantined_at, quarantine_released_at FROM specimens WHERE id = ?').get(specimenId) as unknown as { quarantined_at: string | null; quarantine_released_at: string | null };
      const active = specimen.quarantined_at !== null && specimen.quarantine_released_at === null;
      if (!active) {
        db.prepare("UPDATE specimens SET quarantine_reason = 'RETURN_CONDITION_C', quarantined_at = ?, quarantine_released_at = NULL WHERE id = ?").run(now, specimenId);
      }
    }
    db.prepare('UPDATE loans SET version = version + 1 WHERE id = ?').run(loanId);
    insertEvent(db, { loanId, specimenId, type: 'line_returned', message: '标本 ' + line.specimen_code + ' 归还，验状 ' + condition, createdAt: now, condition });
    if (condition === 'C') {
      insertEvent(db, { loanId, specimenId, type: 'quarantined', message: '标本 ' + line.specimen_code + ' 验状 C，自动进入隔离', createdAt: now, reason: 'RETURN_CONDITION_C' });
    }
    return plain(loanView(db, loadLoanRow(db, loanId)));
  });
}

export function releaseQuarantine(db: DatabaseSync, specimenId: number, body: Record<string, unknown>): { specimen: SpecimenView; events: LoanEventView[] } {
  const reason = requiredText(body.reason, 'reason', 500);
  return withWriteTransaction(db, () => {
    const row = db.prepare('SELECT id, code, quarantined_at, quarantine_released_at FROM specimens WHERE id = ?').get(specimenId) as unknown as { id: number; code: string; quarantined_at: string | null; quarantine_released_at: string | null } | undefined;
    if (!row) throw new ApiError(404, 'NOT_FOUND', '标本不存在');
    if (row.quarantined_at === null || row.quarantine_released_at !== null) {
      throw new ApiError(409, 'NOT_QUARANTINED', '该标本当前不在隔离状态');
    }
    const now = nowIso();
    db.prepare('UPDATE specimens SET quarantine_released_at = ? WHERE id = ?').run(now, specimenId);
    insertEvent(db, { loanId: null, specimenId, type: 'quarantine_released', message: '隔离解除：' + reason, createdAt: now, reason });
    return getSpecimen(db, specimenId);
  });
}

export function exportLoanRows(db: DatabaseSync): string[][] {
  const rows: string[][] = [];
  for (const loan of listLoans(db)) {
    for (const line of loan.lines) {
      rows.push([
        loan.code,
        loan.institutionName,
        loan.status,
        line.specimenCode,
        line.specimenName,
        line.category,
        loan.outboundAt,
        loan.dueAt,
        loan.createdAt,
        String(line.lineNo),
        line.status,
        line.returnCondition ?? '',
      ]);
    }
  }
  return rows;
}