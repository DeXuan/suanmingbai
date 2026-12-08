import { describe, it, expect } from 'vitest';
import { calcLongTermCare } from '../calculators/long-term-care';
import type { CalcOutcome, LongTermCareInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<LongTermCareInput> = {}): CalcOutcome {
  return calcLongTermCare({
    disabilityLevel: 4,
    serviceType: 'institution',
    perCapitaIncome: 60000,
    insuranceType: 'employee',
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

describe('长护险待遇', () => {
  it('核算一：4 级失能职工，收入 60000 → 上限 30000，月报销 1750', () => {
    // 年度上限 = 60000×50% = 30000
    // 报销比例 70%
    // 月报销 = 30000÷12×70% = 2500×0.7 = 1750
    const r = run();
    expect(line(r, '年度支付上限')).toBe(30000);
    expect(line(r, '月报销额')).toBe(1750);
    expect(line(r, '年度报销额')).toBe(21000);
    expect(r.primaryValue).toBe('¥1,750.00');
  });

  it('核算二：3 级失能居民，收入 48000 → 上限 24000，月报销 1000', () => {
    // 年度上限 = 48000×50% = 24000
    // 报销比例 50%
    // 月报销 = 24000÷12×50% = 2000×0.5 = 1000
    const r = run({ disabilityLevel: 3, perCapitaIncome: 48000, insuranceType: 'resident' });
    expect(r.primaryValue).toBe('¥1,000.00');
    expect(line(r, '年度报销额')).toBe(12000);
    expect(r.lines.find((item) => item.label === '保障资格')?.value).toContain('符合');
  });

  it('核算三：5 级失能职工，收入 100000 → 月报销 2916.67', () => {
    // 上限 = 100000×50% = 50000；月 = 50000÷12×0.7 = 2916.666…
    const r = run({ disabilityLevel: 5, perCapitaIncome: 100000 });
    expect(r.primaryValue).toBe('¥2,916.67');
    expect(line(r, '年度报销额')).toBe(35000);
  });

  it('2 级失能不符合起步阶段保障条件', () => {
    const r = run({ disabilityLevel: 2 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes.some((note) => note.includes('起步阶段仅保障重度失能'))).toBe(true);
    expect(r.lines.find((item) => item.label === '保障资格')?.value).toBe('不符合');
  });

  it('0 级失能同样不符合保障条件', () => {
    const r = run({ disabilityLevel: 0 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.lines.find((item) => item.label === '保障资格')?.value).toBe('不符合');
  });

  it('人均可支配收入为 0 时返回 0', () => {
    const r = run({ perCapitaIncome: 0 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes[0]).toContain('大于 0');
  });

  it('职工报销比例高于居民，服务类型只影响口径展示', () => {
    const employee = run({ insuranceType: 'employee' });
    const resident = run({ insuranceType: 'resident' });
    expect(parseMoney(employee.primaryValue)).toBeGreaterThan(parseMoney(resident.primaryValue));

    const home = run({ serviceType: 'home' });
    expect(home.primaryValue).toBe(employee.primaryValue);
    expect(home.lines.find((item) => item.label === '服务类型')?.value).toBe('居家护理');
  });
});