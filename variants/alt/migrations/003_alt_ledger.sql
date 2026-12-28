-- 变体实现专用的只追加事件流水表：行状态由事件折叠得出，而不是可变字段。
CREATE TABLE loan_line_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  line_no INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('approved', 'rejected', 'shipped', 'returned')),
  condition TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_ledger_loan ON loan_line_ledger(loan_id, line_no);
