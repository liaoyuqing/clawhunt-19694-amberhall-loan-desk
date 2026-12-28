-- 变体实现：旧版借展单回填成多行后，同步补写事件流水，
-- 使折叠读模型能还原旧单当时的行状态（已批准/已驳回/已交运/已归还）。
INSERT INTO loan_line_ledger (loan_id, line_no, kind, condition, created_at)
SELECT l.loan_id, l.line_no,
  CASE
    WHEN l.status = 'approved' THEN 'approved'
    WHEN l.status = 'rejected' THEN 'rejected'
    WHEN l.status = 'shipped' THEN 'shipped'
    WHEN l.status = 'returned' THEN 'returned'
    ELSE 'approved'
  END,
  NULL,
  COALESCE(l.shipped_at, l.returned_at, l.created_at)
FROM loan_lines l
JOIN loans ln ON ln.id = l.loan_id
WHERE ln.specimen_id IS NOT NULL
  AND l.status IN ('approved', 'rejected', 'shipped', 'returned');
