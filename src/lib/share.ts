/**
 * 分享链接编解码
 *
 * 输入状态 → JSON → encodeURIComponent → base64url，浏览器与 Node 测试环境均可运行：
 * - 优先使用 btoa / atob；
 * - 环境不支持时用 Buffer 兜底（Node 测试环境）。
 *
 * 分享链接统一使用 `?s=` 参数承载，计算器页面初始化时按字段回填。
 */

/** base64url 仅允许字母、数字、下划线与短横线 */
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof btoa === 'function') {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  throw new Error('当前环境不支持 base64 编码');
}

function base64ToBytes(base64: string): Uint8Array {
  if (typeof atob === 'function') {
    const binary = atob(base64);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  }
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  throw new Error('当前环境不支持 base64 解码');
}

/** 文本（UTF-8）→ base64url */
function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

/** base64url → 文本（UTF-8） */
function fromBase64Url(token: string): string {
  if (!BASE64URL_PATTERN.test(token)) throw new Error('非法 base64url');
  const base64 = token.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return new TextDecoder().decode(base64ToBytes(padded));
}

/** 把状态对象编码为分享 token */
export function encodeShareState(input: Record<string, unknown>): string {
  const json = JSON.stringify(input);
  return toBase64Url(encodeURIComponent(json));
}

/** 从查询串（可含或不含前导 ?）中解析 `s` 参数；失败返回 null */
export function decodeShareState(search: string): Record<string, unknown> | null {
  try {
    const normalized = search.startsWith('?') ? search : `?${search}`;
    const token = new URLSearchParams(normalized).get('s');
    if (!token) return null;
    const json = decodeURIComponent(fromBase64Url(token));
    const parsed: unknown = JSON.parse(json);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}
