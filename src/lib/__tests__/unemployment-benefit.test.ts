import { describe, it, expect } from 'vitest';
import { calcUnemploymentBenefit } from '../calculators/unemployment-benefit';
import type { CalcOutcome, UnemploymentBenefitInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<UnemploymentBenefitInput> = {}): CalcOutcome {
  return calcUnemploymentBenefit({
    contributionYears: 3,
    monthlyStandard: 2000,
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

function text(outcome: CalcOutcome, label: string): string {
  return outcome.lines.find((item) => item.label === label)?.value ?? '';
}

describe('失业保险金', () => {
  it('核算一：缴费 3 年（满 1 不足 5）→ 最长 12 个月，2000×12 = 24000', () => {
    // 缴费 3 年落在第一档（满 1 年不足 5 年），最长 12 个月
    // 总额 = 12 × 2000 = 24000
    const r = run({ contributionYears: 3 });
    expect(line(r, '最长可领月数')).toBe(12);
    expect(line(r, '可领失业金总额')).toBe(24000);
    expect(r.primaryValue).toBe('¥24,000.00');
    expect(text(r, '适用档次')).toBe('满 1 年不足 5 年');
  });

  it('核算二：缴费 7 年（满 5 不足 10）→ 18 个月，2000×18 = 36000', () => {
    // 第二档：满 5 年不足 10 年，最长 18 个月；18 × 2000 = 36000
    const r = run({ contributionYears: 7 });
    expect(line(r, '最长可领月数')).toBe(18);
    expect(line(r, '可领失业金总额')).toBe(36000);
    expect(text(r, '适用档次')).toBe('满 5 年不足 10 年');
  });

  it('核算三：缴费 12 年（10 年以上）→ 24 个月，2000×24 = 48000', () => {
    // 第三档：10 年以上，最长 24 个月；24 × 2000 = 48000
    const r = run({ contributionYears: 12 });
    expect(line(r, '最长可领月数')).toBe(24);
    expect(line(r, '可领失业金总额')).toBe(48000);
    expect(text(r, '适用档次')).toBe('10 年以上');
  });

  it('核算四：缴费 1 年整触发第一档（下限含等于）', () => {
    // 满 1 年即符合条件，落在第一档，12 个月
    const r = run({ contributionYears: 1 });
    expect(line(r, '最长可领月数')).toBe(12);
    expect(line(r, '可领失业金总额')).toBe(24000);
  });

  it('核算五：缴费 5 年整跨入第二档（不足 10 年）', () => {
    // 满 5 年不足 10 年 → 18 个月；18 × 2000 = 36000
    const r = run({ contributionYears: 5 });
    expect(line(r, '最长可领月数')).toBe(18);
    expect(line(r, '可领失业金总额')).toBe(36000);
  });

  it('缴费 10 年整跨入第三档', () => {
    const r = run({ contributionYears: 10 });
    expect(line(r, '最长可领月数')).toBe(24);
    expect(line(r, '可领失业金总额')).toBe(48000);
  });

  it('不同月标准：2400 元/月 × 18 个月 = 43200', () => {
    const r = run({ contributionYears: 8, monthlyStandard: 2400 });
    expect(line(r, '可领失业金总额')).toBe(43200);
  });

  it('不满 1 年不符合领取条件', () => {
    const r = run({ contributionYears: 0.5 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes[0]).toContain('不符合领取条件');
  });

  it('月标准为 0 或负数返回 0', () => {
    expect(run({ monthlyStandard: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ monthlyStandard: -100 }).notes[0]).toContain('大于 0');
  });

  it('输出医保代缴说明', () => {
    const r = run();
    expect(text(r, '领取期间医保')).toBe('由失业保险基金代缴');
    expect(r.notes.join(' ')).toContain('个人不缴费');
  });
});