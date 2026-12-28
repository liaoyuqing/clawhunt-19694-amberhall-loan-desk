-- 需求变更后的结构：借展单拆分为多个标本行；行状态独立流转，整单状态由行派生。
-- 历史借展单原样迁移，id 与 code 不变；归还有验状之前的旧记录 return_condition 为 NULL。
ALTER TABLE specimens ADD COLUMN quarantine_reason TEXT;
ALTER TABLE specimens ADD COLUMN quarantined_at TEXT;
ALTER TABLE specimens ADD COLUMN quarantine_released_at TEXT;

CREATE TABLE loan_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  line_no INTEGER NOT NULL,
  specimen_id INTEGER NOT NULL REFERENCES specimens(id),
  status TEXT NOT NULL CHECK (status IN ('requested', 'approved', 'rejected', 'shipped', 'returned')),
  return_condition TEXT CHECK (return_condition IS NULL OR return_condition IN ('A', 'B', 'C')),
  shipped_at TEXT,
  returned_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE (loan_id, line_no),
  UNIQUE (loan_id, specimen_id)
);

INSERT INTO loan_lines (loan_id, line_no, specimen_id, status, return_condition, shipped_at, returned_at, created_at)
SELECT id, 1, specimen_id,
  CASE status
    WHEN 'submitted' THEN 'requested'
    WHEN 'approved' THEN 'approved'
    WHEN 'rejected' THEN 'rejected'
    WHEN 'shipped' THEN 'shipped'
    WHEN 'completed' THEN 'returned'
    ELSE 'requested'
  END,
  NULL, shipped_at, returned_at, created_at
FROM loans
WHERE specimen_id IS NOT NULL;

CREATE INDEX idx_loan_lines_loan ON loan_lines(loan_id);
CREATE INDEX idx_loan_lines_specimen ON loan_lines(specimen_id);
CREATE INDEX idx_loan_lines_status ON loan_lines(status);
