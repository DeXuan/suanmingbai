/**
 * 导出工具：CSV 下载与剪贴板复制
 *
 * 纯浏览器端实现，不依赖任何第三方库，也不发起网络请求。
 */

/** CSV 公式注入前缀（OWASP：= + - @ 以及制表符/回车开头） */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** CSV 单元格转义：防公式注入 + 含逗号、引号、换行时用双引号包裹，内部引号加倍 */
function escapeCell(cell: string): string {
  const safe = FORMULA_PREFIX.test(cell) ? `'${cell}` : cell;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/** 把二维数组拼成 CSV 文本（不含 BOM，便于单测断言） */
export function buildCsv(rows: ReadonlyArray<ReadonlyArray<string>>): string {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
}

/** 下载 CSV：自动加 UTF-8 BOM，兼容 Excel 中文 */
export function downloadCsv(filename: string, rows: ReadonlyArray<ReadonlyArray<string>>): void {
  const blob = new Blob(['\uFEFF' + buildCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** 复制文本到剪贴板：优先 Clipboard API，失败时回退到 textarea */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 继续走回退方案 */
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
