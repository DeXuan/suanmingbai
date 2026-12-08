import { describe, it, expect } from 'vitest';
import { calcHousingFundWithdraw } from '../calculators/housing-fund-withdraw';
import type { CalcOutcome, HousingFundWithdrawInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<HousingFundWithdrawInput> = {}): CalcOutcome {
  return calcHousingFundWithdraw({
    scene: 'rent',
    city: 'shanghai',
    balance: 50000,
    purchaseAmount: 0,
    annualRepayment: 0,
    monthlyContribution: 0,
    customMonthlyCap: 0,
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

describe('公积金提取额度', () => {
  it('核算一：上海租房参考上限 3000 × 12 = 36000，余额 50000 可提 36000', () => {
    // 参考值：上海 3000 元/月（未核实到政策文号，页面提示以当地为准）
    const r = run();
    expect(line(r, '计算上限')).toBe(36000);
    expect(r.primaryValue).toBe('¥36,000.00');
    expect(line(r, '提取后余额')).toBe(14000);
  });

  it('核算二：上海租房余额 20000 低于年度上限，按余额提取', () => {
    const r = run({ balance: 20000 });
    expect(r.primaryValue).toBe('¥20,000.00');
    expect(line(r, '提取后余额')).toBe(0);
  });

  it('核算三：北京租房 2000 × 12 = 24000（知识库文章口径）', () => {
    const r = run({ city: 'beijing' });
    expect(line(r, '月度提取上限')).toBe(2000);
    expect(r.primaryValue).toBe('¥24,000.00');
    expect(line(r, '提取后余额')).toBe(26000);
  });

  it('深圳租房按月缴存额 80%：月缴存 5000 → 4000/月 → 48000/年', () => {
    const r = run({ city: 'shenzhen', monthlyContribution: 5000 });
    expect(line(r, '月度提取上限')).toBe(4000);
    expect(r.primaryValue).toBe('¥48,000.00');
  });

  it('其他城市按用户填写的月限额：2000 × 12 = 24000', () => {
    const r = run({ city: 'other', customMonthlyCap: 2000 });
    expect(r.primaryValue).toBe('¥24,000.00');
  });

  it('其他城市未填写月限额时提取额度为 0，并提示填写', () => {
    const r = run({ city: 'other', customMonthlyCap: 0 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes.some((note) => note.includes('请填写当地租房月提取限额'))).toBe(true);
  });

  it('购房提取不超过实际购房支出', () => {
    // 购房支出 60000 < 余额 100000 → 60000
    expect(run({ scene: 'purchase', balance: 100000, purchaseAmount: 60000 }).primaryValue).toBe(
      '¥60,000.00',
    );
    // 购房支出 800000 > 余额 100000 → 100000
    expect(run({ scene: 'purchase', balance: 100000, purchaseAmount: 800000 }).primaryValue).toBe(
      '¥100,000.00',
    );
  });

  it('还贷提取不超过当年还款额', () => {
    // min(余额 100000, 当年还款 45000) = 45000
    const r = run({ scene: 'mortgage', balance: 100000, annualRepayment: 45000 });
    expect(r.primaryValue).toBe('¥45,000.00');
    expect(r.lines.find((item) => item.label === '计算依据')?.value).toContain('当年还款额');
  });

  it('账户余额为 0 时返回 0', () => {
    const r = run({ balance: 0 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes[0]).toContain('大于 0');
  });

  it('购房支出或当年还款额为 0 时不可提取', () => {
    expect(run({ scene: 'purchase', purchaseAmount: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ scene: 'mortgage', annualRepayment: 0 }).primaryValue).toBe('¥0.00');
  });
});
