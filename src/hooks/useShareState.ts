import { useCallback, useState } from 'react';
import { decodeShareState } from '../lib/share';

/** 值类型是否与默认值一致（数字额外要求有限值） */
function matchesType(value: unknown, fallback: unknown): boolean {
  if (typeof value !== typeof fallback) return false;
  if (typeof value === 'number') return Number.isFinite(value);
  return true;
}

/**
 * 读取当前 URL `?s=` 中与 key 对应的字段。
 * 字段缺失、类型不匹配或不在 allowed 白名单内时返回 fallback。
 *
 * 重载说明：非泛型重载让 `readSharedValue('x', 35)` 推断为 number/boolean/string，
 * 避免 useState 被收窄成字面量类型；显式泛型用于枚举联合类型。
 */
export function readSharedValue(key: string, fallback: number, allowed?: readonly number[]): number;
export function readSharedValue(key: string, fallback: string, allowed?: readonly string[]): string;
export function readSharedValue(key: string, fallback: boolean): boolean;
export function readSharedValue<T extends string | number | boolean>(
  key: string,
  fallback: T,
  allowed?: readonly T[],
): T;
export function readSharedValue(
  key: string,
  fallback: string | number | boolean,
  allowed?: readonly (string | number | boolean)[],
): string | number | boolean {
  if (typeof window === 'undefined') return fallback;
  const shared = decodeShareState(window.location.search);
  if (!shared || !Object.prototype.hasOwnProperty.call(shared, key)) return fallback;
  const value = shared[key];
  if (!matchesType(value, fallback)) return fallback;
  if (allowed && !allowed.includes(value as string | number | boolean)) return fallback;
  return value as string | number | boolean;
}

/**
 * 把一组默认状态与分享链接合并的通用 Hook。
 * 返回 [当前状态, 局部更新函数]；仅采用类型匹配的字段。
 */
export function useShareState<T extends Record<string, unknown>>(
  defaults: T,
): [T, (patch: Partial<T>) => void] {
  const [state, setState] = useState<T>(() => {
    if (typeof window === 'undefined') return { ...defaults };
    const shared = decodeShareState(window.location.search);
    if (!shared) return { ...defaults };
    const next: Record<string, unknown> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (
        Object.prototype.hasOwnProperty.call(shared, key) &&
        matchesType(shared[key], defaults[key])
      ) {
        next[key] = shared[key];
      }
    }
    return next as T;
  });

  const patch = useCallback((updates: Partial<T>) => {
    setState((prev) => ({ ...prev, ...updates }));
  }, []);

  return [state, patch];
}
