/**
 * 计算方案历史管理
 *
 * 按计算器类型分 key 存 sessionStorage，最多保留 5 个方案。
 * 关闭标签页即清空，符合「不收集输入」的隐私承诺。
 */
import { useCallback, useEffect, useState } from 'react';
import type { CalcOutcome, CalcSnapshot } from '../types';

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

  useEffect(() => {
    writeHistory(calculatorKey, snapshots);
  }, [calculatorKey, snapshots]);

  const save = useCallback((input: object, outcome: CalcOutcome) => {
    setSnapshots((prev) => {
      if (prev.length >= MAX_SNAPSHOTS) return prev;
      return [
        ...prev,
        {
          id: createId(),
          label: nextLabel(prev),
          createdAt: Date.now(),
          input: { ...input },
          outcome,
        },
      ];
    });
  }, []);

  const remove = useCallback((id: string) => {
    setSnapshots((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clear = useCallback(() => {
    setSnapshots([]);
  }, []);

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
