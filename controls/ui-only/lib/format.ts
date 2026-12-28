export function describeError(data: unknown): string {
  const error = (data as { error?: { message?: string; code?: string; blockers?: string[] } } | null)?.error;
  if (!error) return '操作失败，请稍后重试';
  const blockers = error.blockers && error.blockers.length > 0 ? '（' + error.blockers.join('；') + '）' : '';
  return (error.message ?? '操作失败') + blockers;
}
