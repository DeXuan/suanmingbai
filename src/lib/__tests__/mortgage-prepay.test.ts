import { describe, it, expect } from 'vitest';
import { calcMortgagePrepay } from '../calculators/mortgage-prepay';
import type { CalcOutcome, MortgagePrepayInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<MortgagePrepayInput> = {}): CalcOutcome {
  return calcMortgagePrepay({
    remainingPrincipal: 500000,
    remainingMonths: 120,
    annualRate: 4.8,
    prepayAmount: 100000,
    strategy: 'shorten-term',
    penaltyRate: 0,
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

function text(outcome: CalcOutcome, label: string): string {
  return outcome.lines.find((item) => item.label === label)?.value ?? '';
}

describe('房贷提前还款', () => {
  it('核算一：剩余 50 万 / 120 期 / 4.8%，提前还 10 万，缩期省 52381.40', () => {
    // r = 4.8%/12 = 0.004，1.004^120 = 1.614447
    // 原月供 = 500000×0.004×1.614447 ÷ 0.614447 = 5254.53
    // 原剩余利息 = 5254.53×120 − 500000 = 130543.74
    // 缩期：新月供不变，n = ln(5254.53/(5254.53−400000×0.004)) ÷ ln(1.004)
    //       = ln(5254.53/3654.53) ÷ 0.003992 ≈ 90.96 → 91 期
    //       新利息 = 5254.53×91 − 400000 = 78162.34；节省 52381.40
    // 减月供：400000×0.004×1.614447 ÷ 0.614447 = 4203.62
    //         新利息 = 4203.62×120 − 400000 = 104434.99；节省 26108.75
    const r = run();
    expect(line(r, '原月供')).toBeCloseTo(5254.53, 1);
    expect(line(r, '原剩余利息')).toBeCloseTo(130543.74, 1);
    expect(line(r, '缩期·新期数')).toBe(91);
    expect(line(r, '缩期·节省利息')).toBeCloseTo(52381.4, 0);
    expect(line(r, '减月供·新月供')).toBeCloseTo(4203.62, 1);
    expect(line(r, '减月供·节省利息')).toBeCloseTo(26108.75, 0);
    expect(r.primaryValue).toBe('¥52,381.40');
    expect(text(r, '推荐方案')).toContain('缩期');
  });

  it('核算二：零利率 12 万 / 120 期，提前还 6 万 → 期数减半、月供减半、无利息可省', () => {
    // 原月供 = 120000÷120 = 1000；无利息
    // 缩期：60000÷1000 = 60 期，月供仍 1000
    // 减月供：60000÷120 = 500
    const r = run({
      remainingPrincipal: 120000,
      remainingMonths: 120,
      annualRate: 0,
      prepayAmount: 60000,
    });
    expect(line(r, '原月供')).toBe(1000);
    expect(line(r, '缩期·新期数')).toBe(60);
    expect(line(r, '减月供·新月供')).toBe(500);
    expect(line(r, '缩期·节省利息')).toBe(0);
    expect(line(r, '减月供·节省利息')).toBe(0);
    expect(r.primaryValue).toBe('¥0.00');
  });

  it('核算三：提前还清全部本金，剩余利息全部节省 12678.45', () => {
    // 10 万 / 60 期 / 4.8%：月供 1877.97，总利息 1877.97×60−100000 = 12678.45
    // 提前还 10 万后本金为 0，两种方案新利息均为 0，节省 12678.45
    const r = run({
      remainingPrincipal: 100000,
      remainingMonths: 60,
      prepayAmount: 100000,
    });
    expect(line(r, '缩期·新期数')).toBe(0);
    expect(line(r, '减月供·新月供')).toBe(0);
    expect(line(r, '缩期·节省利息')).toBeCloseTo(12678.45, 1);
    expect(r.primaryValue).toBe('¥12,678.45');
  });

  it('核算四：30 万 / 60 期 / 6%，提前还 5 万，缩期省 13798.25 > 减月供 7998.40', () => {
    // r = 0.005，1.005^60 = 1.34885
    // 原月供 = 300000×0.005×1.34885 ÷ 0.34885 = 5799.84
    // 原利息 = 5799.84×60 − 300000 = 47990.43
    // 缩期：n = ln(5799.84/(5799.84−250000×0.005)) ÷ ln(1.005) ≈ 48.9 → 49 期
    //       新利息 = 5799.84×49 − 250000 = 34192.18；节省 13798.25
    // 减月供：新月供 4833.20；新利息 = 4833.20×60 − 250000 = 39992.02；节省 7998.40
    const r = run({
      remainingPrincipal: 300000,
      remainingMonths: 60,
      annualRate: 6,
      prepayAmount: 50000,
    });
    expect(line(r, '缩期·节省利息')).toBeCloseTo(13798.25, 0);
    expect(line(r, '减月供·节省利息')).toBeCloseTo(7998.4, 0);
    expect(line(r, '两方案差额')).toBeCloseTo(5799.84, 0);
    expect(text(r, '推荐方案')).toContain('缩期');
  });

  it('不提前还款时两种方案均无节省、期数月供不变', () => {
    const r = run({ prepayAmount: 0 });
    expect(line(r, '缩期·新期数')).toBe(120);
    expect(line(r, '缩期·节省利息')).toBe(0);
    expect(line(r, '减月供·节省利息')).toBe(0);
    expect(r.primaryValue).toBe('¥0.00');
  });

  it('提前还款超过剩余本金时按本金封顶', () => {
    const r = run({ prepayAmount: 200000, remainingPrincipal: 100000, remainingMonths: 60 });
    expect(line(r, '本次提前还款')).toBe(100000);
    expect(r.lines.find((item) => item.label === '本次提前还款')?.hint).toContain('封顶');
    expect(r.primaryValue).toBe('¥12,678.45');
  });

  it('选择减月供时主结果对应减月供方案', () => {
    const r = run({ strategy: 'reduce-payment' });
    expect(r.primaryLabel).toContain('减月供');
    expect(r.primaryValue).toBe('¥26,108.75');
  });

  it('违约金按提前还款金额比例扣除：2% × 10 万 = 2000，净节省 50381.40', () => {
    // 原节省利息 52381.40 − 违约金 2000 = 50381.40
    const r = run({ penaltyRate: 2 });
    expect(line(r, '违约金')).toBe(2000);
    expect(line(r, '缩期·扣除违约金后净节省')).toBeCloseTo(50381.4, 1);
    expect(r.primaryValue).toBe('¥50,381.40');
  });

  it('违约金高于节省利息时净节省为负，如实展示', () => {
    // 节省 52381.40 − 违约金（10 万 × 60% = 60000）= −7618.60
    const r = run({ penaltyRate: 60 });
    expect(line(r, '违约金')).toBe(60000);
    expect(r.primaryValue).toBe('¥-7,618.60');
  });

  it('剩余本金或期数非法返回 0', () => {
    expect(run({ remainingPrincipal: 0, prepayAmount: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ remainingMonths: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ prepayAmount: -1 }).notes[0]).toContain('不能为负');
  });
});