import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import {
  CALCULATOR_NAMES,
  MAX_SNAPSHOTS,
  clearAllHistory,
  readAllHistory,
  readHistory,
  useCalcHistory,
} from '../useCalcHistory';
import type { CalcOutcome } from '../../types';

const OUTCOME: CalcOutcome = {
  primaryLabel: '本次可报销',
  primaryValue: '¥100.00',
  lines: [{ label: '本次实际报销', value: '¥100.00', highlight: true }],
  notes: [],
};

const INPUT = { region: 'jiangxi', level: 1, eligibleAmount: 500 };

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('useCalcHistory', () => {
  it('保存方案时自动生成「方案 N」标签并写入 sessionStorage', () => {
    const { result } = renderHook(() => useCalcHistory('medical'));

    act(() => result.current.save(INPUT, OUTCOME));

    expect(result.current.snapshots).toHaveLength(1);
    expect(result.current.snapshots[0]?.label).toBe('方案 1');
    expect(result.current.snapshots[0]?.input).toEqual(INPUT);
    expect(result.current.snapshots[0]?.outcome).toEqual(OUTCOME);
    expect(result.current.snapshots[0]?.createdAt).toBeGreaterThan(0);

    const stored = readHistory('medical');
    expect(stored).toHaveLength(1);
    expect(stored[0]?.label).toBe('方案 1');
  });

  it(`最多保存 ${MAX_SNAPSHOTS} 个方案，超出部分丢弃`, () => {
    const { result } = renderHook(() => useCalcHistory('medical'));

    act(() => {
      for (let i = 0; i < MAX_SNAPSHOTS + 2; i += 1) {
        result.current.save(INPUT, OUTCOME);
      }
    });

    expect(result.current.snapshots).toHaveLength(MAX_SNAPSHOTS);
    expect(result.current.snapshots.map((s) => s.label)).toEqual([
      '方案 1',
      '方案 2',
      '方案 3',
      '方案 4',
      '方案 5',
    ]);
  });

  it('删除单个方案后同步更新 storage', () => {
    const { result } = renderHook(() => useCalcHistory('medical'));
    act(() => {
      result.current.save(INPUT, OUTCOME);
      result.current.save(INPUT, OUTCOME);
    });

    const target = result.current.snapshots[0];
    act(() => {
      if (target) result.current.remove(target.id);
    });

    expect(result.current.snapshots).toHaveLength(1);
    expect(result.current.snapshots[0]?.label).toBe('方案 2');
    expect(readHistory('medical')).toHaveLength(1);
  });

  it('删除方案后继续保存会复用最小空闲编号', () => {
    const { result } = renderHook(() => useCalcHistory('medical'));
    act(() => {
      result.current.save(INPUT, OUTCOME);
      result.current.save(INPUT, OUTCOME);
    });

    const first = result.current.snapshots[0];
    act(() => {
      if (first) result.current.remove(first.id);
    });
    act(() => result.current.save(INPUT, OUTCOME));

    expect(result.current.snapshots.map((s) => s.label)).toEqual(['方案 2', '方案 1']);
  });

  it('clear 清空当前计算器的全部方案', () => {
    const { result } = renderHook(() => useCalcHistory('medical'));
    act(() => {
      result.current.save(INPUT, OUTCOME);
      result.current.save(INPUT, OUTCOME);
    });

    act(() => result.current.clear());

    expect(result.current.snapshots).toHaveLength(0);
    expect(readHistory('medical')).toHaveLength(0);
  });

  it('不同计算器使用不同 key 互不干扰', () => {
    const medical = renderHook(() => useCalcHistory('medical'));
    const tax = renderHook(() => useCalcHistory('income-tax'));

    act(() => medical.result.current.save(INPUT, OUTCOME));

    expect(medical.result.current.snapshots).toHaveLength(1);
    expect(tax.result.current.snapshots).toHaveLength(0);
    expect(readHistory('income-tax')).toHaveLength(0);
  });

  it('storage 中为损坏 JSON 时安全降级为空数组', () => {
    sessionStorage.setItem('suanmingbai:history:medical', '{not-json');
    expect(readHistory('medical')).toEqual([]);
    expect(() => renderHook(() => useCalcHistory('medical'))).not.toThrow();
  });

  it('readAllHistory 汇总全部计算器，clearAllHistory 一键清空', () => {
    const { result } = renderHook(() => useCalcHistory('pension'));
    act(() => result.current.save(INPUT, OUTCOME));

    const groups = readAllHistory();
    expect(groups.map((g) => g.key)).toEqual(Object.keys(CALCULATOR_NAMES));
    expect(groups.find((g) => g.key === 'pension')?.snapshots).toHaveLength(1);

    clearAllHistory();
    expect(readAllHistory().every((g) => g.snapshots.length === 0)).toBe(true);
  });
});
