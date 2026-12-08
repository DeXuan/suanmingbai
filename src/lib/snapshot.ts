/** 方案快照的取值与格式化辅助 */
import type { CalcSnapshot } from '../types';

/** 按关键字查找结果明细行的值 */
export function pickLineValue(snapshot: CalcSnapshot, keyword: string): string {
  const line = snapshot.outcome.lines.find((item) => item.label.includes(keyword));
  return line?.value ?? '—';
}

/** 把任意输入值安全转为数字 */
export function toNumber(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : 0;
}

/** 解析格式化金额（¥1,234.56）为数字 */
export function parseMoney(text: string): number {
  const num = Number.parseFloat(text.replace(/[^\d.-]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

/** 时间戳格式化为本地日期时间 */
export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('zh-CN', { hour12: false });
}
