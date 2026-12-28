import { ApiError } from './errors';

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function requiredText(value: unknown, field: string, max: number): string {
  if (typeof value !== 'string') throw new ApiError(400, 'VALIDATION', field + ' 必须是字符串');
  const text = value.trim();
  if (!text) throw new ApiError(400, 'VALIDATION', field + ' 不能为空');
  if (text.length > max) throw new ApiError(400, 'VALIDATION', field + ' 不能超过 ' + max + ' 个字符');
  return text;
}

export function positiveInt(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ApiError(400, 'VALIDATION', field + ' 必须是正整数');
  }
  return value;
}

export function parsePositiveId(raw: string): number {
  if (!/^[1-9]\d*$/.test(raw)) throw new ApiError(404, 'NOT_FOUND', '资源不存在');
  return Number(raw);
}

export function optionalExpectedVersion(body: Record<string, unknown>): number | null {
  const value = body.expectedVersion;
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ApiError(400, 'VALIDATION', 'expectedVersion 必须是正整数');
  }
  return value;
}
