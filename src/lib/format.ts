/** 统一格式化工具 */

/** 金额格式化：¥1,234.56 */
export function formatMoney(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return (
    '¥' +
    safe.toLocaleString('zh-CN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
}

/** 百分比：12.34% */
export function formatPercent(value: number, digits = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(digits)}%`;
}

/** 纯数字千分位 */
export function formatNumber(value: number, digits = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}
