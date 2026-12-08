import { describe, it, expect } from 'vitest';
import { calcMedicalAccount } from '../calculators/medical-account';
import type { CalcOutcome, MedicalAccountInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<MedicalAccountInput> = {}): CalcOutcome {
  return calcMedicalAccount({
    status: 'active',
    contributionBase: 10000,
    unitRate: 0,
    retireMonthly: 0,
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

function text(outcome: CalcOutcome, label: string): string {
  return outcome.lines.find((item) => item.label === label)?.value ?? '';
}

describe('医保个人账户', () => {
  it('核算一：在职基数 10000、单位划入 0 → 个人 2% 划入 200，年度 2400', () => {
    // 个人缴费 = 10000 × 2% = 200；单位划入 = 10000 × 0% = 0
    // 每月合计 200；年度 = 200 × 12 = 2400
    const r = run({ contributionBase: 10000, unitRate: 0 });
    expect(line(r, '个人缴费划入')).toBe(200);
    expect(line(r, '单位缴费划入')).toBe(0);
    expect(line(r, '每月划入合计')).toBe(200);
    expect(line(r, '年度累计划入')).toBe(2400);
    expect(r.primaryValue).toBe('¥200.00');
  });

  it('核算二：在职基数 8000、单位划入 1% → 160+80 = 240，年度 2880', () => {
    // 个人 = 8000 × 2% = 160；单位 = 8000 × 1% = 80
    // 合计 240；年度 2880
    const r = run({ contributionBase: 8000, unitRate: 1 });
    expect(line(r, '个人缴费划入')).toBe(160);
    expect(line(r, '单位缴费划入')).toBe(80);
    expect(line(r, '每月划入合计')).toBe(240);
    expect(line(r, '年度累计划入')).toBe(2880);
  });

  it('核算三：退休定额 100 元/月 → 每月 100，年度 1200', () => {
    // 退休人员按当地定额划入，不再按缴费基数计算
    const r = run({ status: 'retired', retireMonthly: 100 });
    expect(r.primaryValue).toBe('¥100.00');
    expect(line(r, '年度累计划入')).toBe(1200);
    expect(text(r, '划入方式')).toBe('当地定额划入');
  });

  it('核算四：在职基数 15000、单位 0.5% → 300+75 = 375，年度 4500', () => {
    // 个人 = 15000 × 2% = 300；单位 = 15000 × 0.5% = 75
    // 合计 375；年度 4500
    const r = run({ contributionBase: 15000, unitRate: 0.5 });
    expect(line(r, '每月划入合计')).toBe(375);
    expect(line(r, '年度累计划入')).toBe(4500);
  });

  it('占缴费基数比例恰为个人与单位比例之和', () => {
    const r = run({ contributionBase: 20000, unitRate: 2 });
    // 2% + 2% = 4% → formatPercent(4, 2) = '4.00%'
    expect(text(r, '占缴费基数比例')).toBe('4.00%');
    expect(line(r, '每月划入合计')).toBe(800);
  });

  it('退休定额为 0 时输出 0 但保留家庭共济说明', () => {
    const r = run({ status: 'retired', retireMonthly: 0 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(text(r, '家庭共济')).toContain('配偶、父母、子女');
  });

  it('在职未填缴费基数返回 0', () => {
    const r = run({ contributionBase: 0 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes[0]).toContain('大于 0');
  });

  it('退休定额负数返回 0', () => {
    const r = run({ status: 'retired', retireMonthly: -10 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes[0]).toContain('不能为负');
  });

  it('口径说明注明门诊共济改革后单位缴费不再划入', () => {
    const r = run();
    expect(r.notes.join(' ')).toContain('单位缴费不再划入');
    expect(r.lines.find((item) => item.label === '单位划入比例')?.hint).toContain('门诊共济');
  });
});