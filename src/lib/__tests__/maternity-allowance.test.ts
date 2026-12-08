import { describe, it, expect } from 'vitest';
import { calcMaternityAllowance } from '../calculators/maternity-allowance';
import type { CalcOutcome, MaternityAllowanceInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<MaternityAllowanceInput> = {}): CalcOutcome {
  return calcMaternityAllowance({
    unitAverageWage: 8000,
    leaveDays: 158,
    deliveryType: 'natural',
    babies: 1,
    selfMonthlyWage: 0,
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

function text(outcome: CalcOutcome, label: string): string {
  return outcome.lines.find((item) => item.label === label)?.value ?? '';
}

describe('生育津贴', () => {
  it('核算一：月平均工资 8000、产假 158 天 → 日基数 266.67，津贴 42133.33', () => {
    // 日计发基数 = 8000 ÷ 30 = 266.666667
    // 津贴 = 266.666667 × 158 = 42133.33
    const r = run();
    expect(line(r, '日计发基数')).toBe(266.67);
    expect(line(r, '产假总天数')).toBe(158);
    expect(line(r, '津贴总额')).toBe(42133.33);
    expect(r.primaryValue).toBe('¥42,133.33');
  });

  it('核算二：剖宫产 +15 天 → 173 天，津贴 46133.33', () => {
    // 158 + 15 = 173 天；266.666667 × 173 = 46133.33
    const r = run({ deliveryType: 'cesarean' });
    expect(line(r, '产假总天数')).toBe(173);
    expect(line(r, '津贴总额')).toBe(46133.33);
    expect(line(r, '难产增加天数')).toBe(15);
  });

  it('核算三：双胞胎 +15 天 → 173 天，三胞胎 +30 天 → 188 天', () => {
    // 双胎：158 + 15 = 173 → 266.666667 × 173 = 46133.33
    // 三胎：158 + 30 = 188 → 266.666667 × 188 = 50133.33
    const twins = run({ babies: 2 });
    expect(line(twins, '产假总天数')).toBe(173);
    expect(line(twins, '津贴总额')).toBe(46133.33);

    const triplets = run({ babies: 3 });
    expect(line(triplets, '产假总天数')).toBe(188);
    expect(line(triplets, '津贴总额')).toBe(50133.33);
  });

  it('核算四：剖宫产 + 双胞胎 → 158+15+15 = 188 天，津贴 50133.33', () => {
    // 加成叠加：158 + 15（难产）+ 15（多一胎）= 188 天
    const r = run({ deliveryType: 'cesarean', babies: 2 });
    expect(line(r, '产假总天数')).toBe(188);
    expect(line(r, '津贴总额')).toBe(50133.33);
    expect(r.lines.find((item) => item.label === '难产增加天数')).toBeTruthy();
    expect(r.lines.find((item) => item.label === '多胞胎增加天数')).toBeTruthy();
  });

  it('核算五：本人月工资 12000 > 单位平均工资 8000，差额 21066.67 由单位补足', () => {
    // 本人应得 = 12000 ÷ 30 × 158 = 63200
    // 津贴 42133.33；差额 = 63200 − 42133.33 = 21066.67
    const r = run({ selfMonthlyWage: 12000 });
    expect(line(r, '本人应得工资总额')).toBe(63200);
    expect(line(r, '单位应补差额')).toBe(21066.67);
    expect(r.notes.join(' ')).toContain('由用人单位补足');
  });

  it('本人工资低于单位平均工资时无差额补足', () => {
    // 本人应得 = 5000 ÷ 30 × 158 = 26333.33 < 津贴 42133.33，差额 0
    const r = run({ selfMonthlyWage: 5000 });
    expect(line(r, '单位应补差额')).toBe(0);
    expect(r.notes.join(' ')).toContain('无需单位补足');
  });

  it('地方奖励假不同：产假 128 天、月均 6000 → 津贴 25600', () => {
    // 6000 ÷ 30 = 200；200 × 128 = 25600
    const r = run({ unitAverageWage: 6000, leaveDays: 128 });
    expect(line(r, '产假总天数')).toBe(128);
    expect(line(r, '津贴总额')).toBe(25600);
  });

  it('三胞胎 + 月均 9000 → 56400', () => {
    // 9000 ÷ 30 = 300；300 × 188 = 56400
    const r = run({ unitAverageWage: 9000, babies: 3 });
    expect(line(r, '津贴总额')).toBe(56400);
  });

  it('未输入本人工资时不显示差额行', () => {
    const r = run({ selfMonthlyWage: 0 });
    expect(r.lines.find((item) => item.label === '单位应补差额')).toBeUndefined();
  });

  it('非法输入返回 0', () => {
    expect(run({ unitAverageWage: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ leaveDays: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ unitAverageWage: -1 }).notes[0]).toContain('大于 0');
  });

  it('口径说明提示各省奖励假不同', () => {
    const r = run();
    expect(r.notes.join(' ')).toContain('各省奖励假');
    expect(text(r, '基础产假天数')).toContain('158');
  });
});