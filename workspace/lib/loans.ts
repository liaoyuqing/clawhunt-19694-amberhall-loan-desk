import type { DatabaseSync } from 'node:sqlite';
import { ApiError } from './errors';
import { isIsoDate, optionalExpectedVersion, positiveInt, requiredText } from './validation';

export type LoanStatus = 'submitted' | 'approved' | 'rejected' | 'shipped' | 'completed';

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
  specimenId: number;
  specimenCode: string;
  specimenName: string;
  category: string;
  outboundAt: string;
  dueAt: string;
  status: LoanStatus;
  version: number;
  rejectReason: string | null;
  shippedAt: string | null;
  returnedAt: string | null;
  createdAt: string;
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
  specimen_id: number | null;
  specimen_code: string | null;
  specimen_name: string | null;
  category: string | null;
  outbound_at: string;
  due_at: string;
  status: LoanStatus;
  reject_reason: string | null;
  shipped_at: string | null;
  returned_at: string | null;
  version: number;
  created_at: string;
}

const LEGACY_CSV_COLUMNS = ['loanCode', 'institution', 'status', 'specimenCode', 'specimenName', 'category', 'outboundAt', 'dueAt', 'createdAt'];
export const CSV_COLUMNS = [...LEGACY_CSV_COLUMNS];

export function nowIso(): string {
  return new Date().toISOString();
}

function plain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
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
  event: { loanId: number; specimenId: number | null; type: string; message: string; createdAt: string; reason?: string | null },
): void {
  db.prepare('INSERT INTO events (loan_id, specimen_id, type, message, reason, condition, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').
    run(event.loanId, event.specimenId, event.type, event.message, event.reason ?? null, null, event.createdAt);
}

const LOAN_SELECT =
  'SELECT l.id, l.code, l.institution_id, i.name AS institution_name, l.requester, l.purpose, l.specimen_id, ' +
  's.code AS specimen_code, s.name AS specimen_name, s.category, l.outbound_at, l.due_at, l.status, l.reject_reason, ' +
  'l.shipped_at, l.returned_at, l.version, l.created_at ' +
  'FROM loans l JOIN institutions i ON i.id = l.institution_id LEFT JOIN specimens s ON s.id = l.specimen_id ';

function mapLoan(db: DatabaseSync, row: LoanRow): LoanView {
  const events = db.prepare(
    'SELECT e.id, e.type, e.message, s.code AS specimen_code, e.reason, e.condition, e.created_at ' +
    'FROM events e LEFT JOIN specimens s ON s.id = e.specimen_id WHERE e.loan_id = ? ORDER BY e.id',
  ).all(row.id) as unknown as { id: number; type: string; message: string; specimen_code: string | null; reason: string | null; condition: string | null; created_at: string }[];
  return {
    id: row.id,
    code: row.code,
    institutionId: row.institution_id,
    institutionName: row.institution_name,
    requester: row.requester,
    purpose: row.purpose,
    specimenId: row.specimen_id ?? 0,
    specimenCode: row.specimen_code ?? '',
    specimenName: row.specimen_name ?? '',
    category: row.category ?? '',
    outboundAt: row.outbound_at,
    dueAt: row.due_at,
    status: row.status,
    version: row.version,
    rejectReason: row.reject_reason ?? null,
    shippedAt: row.shipped_at ?? null,
    returnedAt: row.returned_at ?? null,
    createdAt: row.created_at,
    events: events.map((event) => ({
      id: event.id,
      type: event.type,
      message: event.message,
      specimenCode: event.specimen_code ?? null,
      reason: event.reason ?? null,
      condition: event.condition ?? null,
      createdAt: event.created_at,
    })),
  };
}

export function listInstitutions(db: DatabaseSync): InstitutionView[] {
  const rows = db.prepare('SELECT id, code, name FROM institutions ORDER BY id').all() as unknown as InstitutionView[];
  return plain(rows);
}

export function listLoans(db: DatabaseSync): LoanView[] {
  const rows = db.prepare(LOAN_SELECT + 'ORDER BY l.id').all() as unknown as LoanRow[];
  return plain(rows.map((row) => mapLoan(db, row)));
}

export function getLoan(db: DatabaseSync, loanId: number): LoanView {
  const row = db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow | undefined;
  if (!row) throw new ApiError(404, 'NOT_FOUND', '借展单不存在');
  return plain(mapLoan(db, row));
}

export function listSpecimens(db: DatabaseSync, q = '', category = ''): SpecimenView[] {
  const like = '%' + q + '%';
  const rows = db.prepare(
    'SELECT s.id, s.code, s.name, s.category, s.locality, s.collected_year, s.description, ' +
    "CASE WHEN EXISTS (SELECT 1 FROM loans l WHERE l.specimen_id = s.id AND l.status IN ('approved', 'shipped')) THEN 1 ELSE 0 END AS on_loan " +
    'FROM specimens s ' +
    "WHERE (? = '' OR s.code LIKE ? OR s.name LIKE ? OR s.locality LIKE ?) AND (? = '' OR s.category = ?) ORDER BY s.code",
  ).all(q, like, like, like, category, category) as unknown as (Omit<SpecimenView, 'onLoan'> & { on_loan: number })[];
  return plain(rows.map((row) => ({ ...row, onLoan: Number(row.on_loan) === 1 })));
}

export function getSpecimen(db: DatabaseSync, specimenId: number): { specimen: SpecimenView; events: LoanEventView[] } {
  const rows = listSpecimens(db);
  const specimen = rows.find((item) => item.id === specimenId);
  if (!specimen) throw new ApiError(404, 'NOT_FOUND', '标本不存在');
  const events = db.prepare(
    'SELECT e.id, e.type, e.message, s.code AS specimen_code, e.reason, e.condition, e.created_at ' +
    'FROM events e LEFT JOIN specimens s ON s.id = e.specimen_id WHERE e.specimen_id = ? ORDER BY e.id',
  ).all(specimenId) as unknown as { id: number; type: string; message: string; specimen_code: string | null; reason: string | null; condition: string | null; created_at: string }[];
  return plain({
    specimen,
    events: events.map((event) => ({
      id: event.id,
      type: event.type,
      message: event.message,
      specimenCode: event.specimen_code ?? null,
      reason: event.reason ?? null,
      condition: event.condition ?? null,
      createdAt: event.created_at,
    })),
  });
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

export function createLoan(db: DatabaseSync, body: Record<string, unknown>): LoanView {
  const institutionId = positiveInt(body.institutionId, 'institutionId');
  const requester = requiredText(body.requester, 'requester', 80);
  const purpose = requiredText(body.purpose, 'purpose', 500);
  const outboundAt = body.outboundAt;
  const dueAt = body.dueAt;
  if (!isIsoDate(outboundAt)) throw new ApiError(400, 'VALIDATION', 'outboundAt 必须是 YYYY-MM-DD 日期');
  if (!isIsoDate(dueAt)) throw new ApiError(400, 'VALIDATION', 'dueAt 必须是 YYYY-MM-DD 日期');
  if (outboundAt > dueAt) throw new ApiError(400, 'VALIDATION', '借出日期不能晚于应还日期');
  const specimenId = positiveInt(body.specimenId, 'specimenId');
  if (!db.prepare('SELECT id FROM institutions WHERE id = ?').get(institutionId)) {
    throw new ApiError(400, 'VALIDATION', '出借机构不存在');
  }
  if (!db.prepare('SELECT id FROM specimens WHERE id = ?').get(specimenId)) {
    throw new ApiError(400, 'VALIDATION', '标本 ' + specimenId + ' 不存在');
  }
  return withWriteTransaction(db, () => {
    const createdAt = nowIso();
    const code = nextLoanCode(db);
    const inserted = db.prepare(
      'INSERT INTO loans (code, institution_id, requester, purpose, specimen_id, outbound_at, due_at, status, version, created_at) ' +
      "VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted', 1, ?)",
    ).run(code, institutionId, requester, purpose, specimenId, outboundAt, dueAt, createdAt);
    const loanId = Number(inserted.lastInsertRowid);
    insertEvent(db, { loanId, specimenId, type: 'created', message: '借展单创建', createdAt });
    return mapLoan(db, db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow);
  });
}

export function approveLoan(db: DatabaseSync, loanId: number, body: Record<string, unknown>): LoanView {
  const expected = optionalExpectedVersion(body);
  return withWriteTransaction(db, () => {
    const loan = db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow | undefined;
    if (!loan) throw new ApiError(404, 'NOT_FOUND', '借展单不存在');
    if (expected !== null && expected !== loan.version) {
      throw new ApiError(409, 'VERSION_CONFLICT', '借展单已被修改，当前版本为 ' + loan.version);
    }
    if (loan.status !== 'submitted') throw new ApiError(409, 'INVALID_STATE', '只有待审核的借展单可以批准');
    const now = nowIso();
    db.prepare("UPDATE loans SET status = 'approved', version = version + 1 WHERE id = ?").run(loanId);
    insertEvent(db, { loanId, specimenId: loan.specimen_id, type: 'approved', message: '借展单批准', createdAt: now });
    return mapLoan(db, db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow);
  });
}

export function rejectLoan(db: DatabaseSync, loanId: number, body: Record<string, unknown>): LoanView {
  const reason = requiredText(body.reason, 'reason', 500);
  const expected = optionalExpectedVersion(body);
  return withWriteTransaction(db, () => {
    const loan = db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow | undefined;
    if (!loan) throw new ApiError(404, 'NOT_FOUND', '借展单不存在');
    if (expected !== null && expected !== loan.version) {
      throw new ApiError(409, 'VERSION_CONFLICT', '借展单已被修改，当前版本为 ' + loan.version);
    }
    if (loan.status !== 'submitted') throw new ApiError(409, 'INVALID_STATE', '只有待审核的借展单可以驳回');
    const now = nowIso();
    db.prepare("UPDATE loans SET status = 'rejected', reject_reason = ?, version = version + 1 WHERE id = ?").run(reason, loanId);
    insertEvent(db, { loanId, specimenId: loan.specimen_id, type: 'rejected', message: '借展单驳回', createdAt: now, reason });
    return mapLoan(db, db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow);
  });
}

export function shipLoan(db: DatabaseSync, loanId: number, body: Record<string, unknown>): LoanView {
  const expected = optionalExpectedVersion(body);
  return withWriteTransaction(db, () => {
    const loan = db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow | undefined;
    if (!loan) throw new ApiError(404, 'NOT_FOUND', '借展单不存在');
    if (expected !== null && expected !== loan.version) {
      throw new ApiError(409, 'VERSION_CONFLICT', '借展单已被修改，当前版本为 ' + loan.version);
    }
    if (loan.status !== 'approved') throw new ApiError(409, 'INVALID_STATE', '只有已批准的借展单可以交运');
    const now = nowIso();
    db.prepare("UPDATE loans SET status = 'shipped', shipped_at = ?, version = version + 1 WHERE id = ?").run(now, loanId);
    insertEvent(db, { loanId, specimenId: loan.specimen_id, type: 'shipped', message: '标本 ' + loan.specimen_code + ' 已交运', createdAt: now });
    return mapLoan(db, db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow);
  });
}

export function returnLoan(db: DatabaseSync, loanId: number, body: Record<string, unknown>): LoanView {
  const expected = optionalExpectedVersion(body);
  return withWriteTransaction(db, () => {
    const loan = db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow | undefined;
    if (!loan) throw new ApiError(404, 'NOT_FOUND', '借展单不存在');
    if (expected !== null && expected !== loan.version) {
      throw new ApiError(409, 'VERSION_CONFLICT', '借展单已被修改，当前版本为 ' + loan.version);
    }
    if (loan.status !== 'shipped') throw new ApiError(409, 'INVALID_STATE', '只有已交运的借展单可以归还');
    const now = nowIso();
    db.prepare("UPDATE loans SET status = 'completed', returned_at = ?, version = version + 1 WHERE id = ?").run(now, loanId);
    insertEvent(db, { loanId, specimenId: loan.specimen_id, type: 'returned', message: '标本 ' + loan.specimen_code + ' 已归还', createdAt: now });
    return mapLoan(db, db.prepare(LOAN_SELECT + 'WHERE l.id = ?').get(loanId) as unknown as LoanRow);
  });
}

export function exportLoanRows(db: DatabaseSync): string[][] {
  const rows: string[][] = [];
  for (const loan of listLoans(db)) {
    rows.push([
      loan.code,
      loan.institutionName,
      loan.status,
      loan.specimenCode,
      loan.specimenName,
      loan.category,
      loan.outboundAt,
      loan.dueAt,
      loan.createdAt,
    ]);
  }
  return rows;
}
