function escapeCell(value: string): string {
  return /[",\r\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
}

export function toCsv(columns: readonly string[], rows: string[][]): string {
  const lines = [columns.join(','), ...rows.map((row) => row.map(escapeCell).join(','))];
  return lines.join('\n') + '\n';
}
