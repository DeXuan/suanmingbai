/**
 * 数据服务客户端（同源 /toolapi）
 *
 * 所有请求失败都返回 null，由调用方回退到本地缓存，
 * 保证离线、旧环境或 API 未部署时应用仍可用。
 */
import type { CalcOutcome, CalcSnapshot } from '../types';

const API_BASE = '/toolapi';

async function request<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (typeof fetch !== 'function') return null;
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', ...(init?.headers || {}) },
      ...init,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

interface SnapshotPayload {
  id: string;
  calculator_key: string;
  label: string;
  input: Record<string, unknown>;
  outcome: CalcOutcome;
  created_at: number;
}

export async function fetchSnapshots(calculatorKey?: string): Promise<CalcSnapshot[] | null> {
  const suffix = calculatorKey ? `?calculator_key=${encodeURIComponent(calculatorKey)}` : '';
  const data = await request<{ snapshots: Array<{ id: string; label: string; createdAt: number; input: Record<string, unknown>; outcome: CalcOutcome }> }>(
    `/suanmingbai/snapshots${suffix}`,
  );
  return data?.snapshots ?? null;
}

export async function pushSnapshot(calculatorKey: string, snapshot: CalcSnapshot): Promise<boolean> {
  const payload: SnapshotPayload = {
    id: snapshot.id,
    calculator_key: calculatorKey,
    label: snapshot.label,
    input: snapshot.input,
    outcome: snapshot.outcome,
    created_at: snapshot.createdAt,
  };
  return (await request('/suanmingbai/snapshots', { method: 'POST', body: JSON.stringify(payload) })) !== null;
}

export async function deleteSnapshot(id: string): Promise<void> {
  await request(`/suanmingbai/snapshots/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function clearSnapshots(calculatorKey?: string): Promise<void> {
  const suffix = calculatorKey ? `?calculator_key=${encodeURIComponent(calculatorKey)}` : '';
  await request(`/suanmingbai/snapshots${suffix}`, { method: 'DELETE' });
}
