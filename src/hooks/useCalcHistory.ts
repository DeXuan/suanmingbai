/**
 * 计算方案历史管理
 *
 * 主存储：PostgreSQL（通过同源 /toolapi），按匿名 Cookie 隔离；
 * 本地 sessionStorage 作为离线缓存与降级方案，最多保留 5 个方案。
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CalcOutcome, CalcSnapshot } from '../types';
import { clearSnapshots, deleteSnapshot, fetchSnapshots, pushSnapshot } from '../lib/api';

export const MAX_SNAPSHOTS = 5;

const STORAGE_PREFIX = 'suanmingbai:history:';

/** 计算器注册表：key → 展示名称（历史记录页按此遍历） */
export const CALCULATOR_NAMES = {
  medical: '医保门诊报销',
  'housing-fund': '公积金贷款',
  'income-tax': '个税汇算',
  subsidy: '国补到手价',
  pension: '养老金测算',
  'year-end-bonus': '年终奖计税',
  'long-term-care': '长护险待遇',
  'settlement-points': '落户积分',
  'mortgage-prepay': '房贷提前还款',
  'housing-fund-withdraw': '公积金提取额度',
  'mortgage-rate': '房贷利率转换',
  'maternity-allowance': '生育津贴',
  'unemployment-benefit': '失业保险金',
  'work-injury': '工伤赔偿',
  'medical-account': '医保个人账户',
} as const;

export type CalculatorKey = keyof typeof CALCULATOR_NAMES;

export interface UseCalcHistoryResult {
  snapshots: CalcSnapshot[];
  save: (input: object, outcome: CalcOutcome) => void;
  remove: (id: string) => void;
  clear: () => void;
}

function storageKey(calculatorKey: string): string {
  return `${STORAGE_PREFIX}${calculatorKey}`;
}

function isSnapshot(value: unknown): value is CalcSnapshot {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.label === 'string' &&
    typeof item.createdAt === 'number' &&
    typeof item.input === 'object' &&
    item.input !== null &&
    typeof item.outcome === 'object' &&
    item.outcome !== null
  );
}

/** 读取某个计算器的全部快照（容错：解析失败返回空数组） */
export function readHistory(calculatorKey: string): CalcSnapshot[] {
  try {
    const raw = sessionStorage.getItem(storageKey(calculatorKey));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isSnapshot).slice(0, MAX_SNAPSHOTS);
  } catch {
    return [];
  }
}

function writeHistory(calculatorKey: string, snapshots: CalcSnapshot[]): void {
  try {
    sessionStorage.setItem(storageKey(calculatorKey), JSON.stringify(snapshots));
  } catch {
    /* 存储不可用时静默降级为内存态 */
  }
}

/** 清空所有计算器的历史（历史记录页「一键清空」） */
export function clearAllHistory(): void {
  for (const key of Object.keys(CALCULATOR_NAMES)) {
    try {
      sessionStorage.removeItem(storageKey(key));
    } catch {
      /* 忽略存储异常 */
    }
  }
}

function createId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    /* 忽略并降级 */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** 生成下一个未占用的方案编号，删除中间方案后不会重号 */
function nextLabel(snapshots: CalcSnapshot[]): string {
  const used = new Set<number>();
  for (const item of snapshots) {
    const match = /^方案 (\d+)$/.exec(item.label);
    if (match) used.add(Number(match[1]));
  }
  let n = 1;
  while (used.has(n)) n += 1;
  return `方案 ${n}`;
}

export function useCalcHistory(calculatorKey: string): UseCalcHistoryResult {
  const [snapshots, setSnapshots] = useState<CalcSnapshot[]>(() => readHistory(calculatorKey));
  const snapshotsRef = useRef<CalcSnapshot[]>(snapshots);

  useEffect(() => {
    snapshotsRef.current = snapshots;
    writeHistory(calculatorKey, snapshots);
  }, [calculatorKey, snapshots]);

  // 启动时从服务端同步；服务端为空而本地有旧数据时，把本地快照补传
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const remote = await fetchSnapshots(calculatorKey);
      if (cancelled || remote === null) return;
      if (remote.length > 0) {
        setSnapshots(remote);
        writeHistory(calculatorKey, remote);
      } else {
        for (const snapshot of readHistory(calculatorKey)) {
          await pushSnapshot(calculatorKey, snapshot);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [calculatorKey]);

  const save = useCallback(
    (input: object, outcome: CalcOutcome) => {
      const current = snapshotsRef.current;
      if (current.length >= MAX_SNAPSHOTS) return;
      const snapshot: CalcSnapshot = {
        id: createId(),
        label: nextLabel(current),
        createdAt: Date.now(),
        input: { ...input },
        outcome,
      };
      const next = [...current, snapshot];
      snapshotsRef.current = next;
      setSnapshots(next);
      void pushSnapshot(calculatorKey, snapshot);
    },
    [calculatorKey],
  );

  const remove = useCallback((id: string) => {
    const next = snapshotsRef.current.filter((item) => item.id !== id);
    snapshotsRef.current = next;
    setSnapshots(next);
    void deleteSnapshot(id);
  }, []);

  const clear = useCallback(() => {
    snapshotsRef.current = [];
    setSnapshots([]);
    void clearSnapshots(calculatorKey);
  }, [calculatorKey]);

  return { snapshots, save, remove, clear };
}

/** 历史记录页用：按计算器汇总全部快照 */
export function readAllHistory(): Array<{
  key: CalculatorKey;
  name: string;
  snapshots: CalcSnapshot[];
}> {
  return (Object.keys(CALCULATOR_NAMES) as CalculatorKey[]).map((key) => ({
    key,
    name: CALCULATOR_NAMES[key],
    snapshots: readHistory(key),
  }));
}

/** 历史记录页用：优先从服务端拉取并分组，失败时回退本地缓存 */
export async function fetchAllHistory(): Promise<
  Array<{ key: CalculatorKey; name: string; snapshots: CalcSnapshot[] }>
> {
  const remote = await fetchSnapshots();
  if (remote === null) return readAllHistory();
  const list = remote as Array<CalcSnapshot & { calculatorKey?: string }>;
  return (Object.keys(CALCULATOR_NAMES) as CalculatorKey[]).map((key) => ({
    key,
    name: CALCULATOR_NAMES[key],
    snapshots: list
      .filter((item) => item.calculatorKey === key)
      .map(({ calculatorKey: _calculatorKey, ...snapshot }) => snapshot),
  }));
}
