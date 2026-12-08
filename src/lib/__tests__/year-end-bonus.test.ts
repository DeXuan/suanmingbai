import { describe, it, expect } from 'vitest';
import { calcYearEndBonus } from '../calculators/year-end-bonus';
import type { CalcOutcome, YearEndBonusInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<YearEndBonusInput> = {}): CalcOutcome {
  return calcYearEndBonus({
    bonus: 0,
    annualIncome: 0,
    socialInsurance: 0,
    specialDeductions: 0,
    otherDeductions: 0,
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

describe('年终奖计税', () => {
  it('核算一：年终奖 36000（÷12=3000 落在 3% 档），单独 4560 vs 并入 7080', () => {
    // 单独：年终奖 36000×3%−0 = 1080；工资 120000−60000=60000 → 60000×10%−2520 = 3480
    //       合计 1080+3480 = 4560
    // 并入：(120000+36000)−60000 = 96000 → 96000×10%−2520 = 7080
    // 差额 7080−4560 = 2520，单独计税更省
    const r = run({ bonus: 36000, annualIncome: 120000 });
    expect(line(r, '单独计税·年终奖税额')).toBe(1080);
    expect(line(r, '单独计税·合计税额')).toBe(4560);
    expect(line(r, '并入综合所得·合计税额')).toBe(7080);
    expect(r.primaryValue).toBe('¥2,520.00');
    expect(r.primaryLabel).toContain('单独计税');
  });

  it('核算二：年终奖 120000（÷12=10000 落在 10% 档），并入更省 2310', () => {
    // 单独：120000×10%−210 = 11790；工资 60000−60000=0 → 0；合计 11790
    // 并入：180000−60000=120000 → 120000×10%−2520 = 9480
    // 差额 11790−9480 = 2310，并入更省
    const r = run({ bonus: 120000, annualIncome: 60000 });
    expect(line(r, '单独计税·年终奖税额')).toBe(11790);
    expect(line(r, '单独计税·合计税额')).toBe(11790);
    expect(line(r, '并入综合所得·合计税额')).toBe(9480);
    expect(r.primaryLabel).toContain('并入综合所得');
    expect(r.primaryValue).toBe('¥2,310.00');
  });

  it('核算三：年终奖 1000000 触及 45% 档，速算扣除 15160', () => {
    // 1000000÷12 = 83333.33 > 80000 → 45% / 15160
    // 1000000×45%−15160 = 450000−15160 = 434840
    const r = run({ bonus: 1000000 });
    expect(r.lines.find((item) => item.label === '单独计税·适用税率')?.value).toBe('45%');
    expect(line(r, '单独计税·年终奖税额')).toBe(434840);
  });

  it('核算四：3000 元临界点，36000 与 36012 相差一个税率档', () => {
    // 36000÷12 = 3000 → 3%：36000×3% = 1080
    // 36012÷12 = 3001 → 10%：36012×10%−210 = 3601.2−210 = 3391.2
    expect(line(run({ bonus: 36000 }), '单独计税·年终奖税额')).toBeCloseTo(1080, 2);
    expect(line(run({ bonus: 36012 }), '单独计税·年终奖税额')).toBeCloseTo(3391.2, 2);
  });

  it('年终奖为 0 时返回 0', () => {
    const r = run({ bonus: 0, annualIncome: 200000 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.lines).toHaveLength(0);
  });

  it('负数年终奖非法', () => {
    const r = run({ bonus: -1000, annualIncome: 100000 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes[0]).toContain('不能为负数');
  });

  it('专项附加扣除 48000：单独 1440 vs 并入 2280，单独仍更省 840', () => {
    // 无扣除：单独 1080+3480=4560；并入 (120000+36000−60000)=96000 → 7080
    // 有 48000 扣除：工资应纳税所得 120000−108000=12000 → 3% 档，12000×3%=360
    //                单独合计 1080+360 = 1440
    // 并入：(156000−108000)=48000 → 48000×10%−2520 = 2280
    // 差额 2280−1440 = 840
    const without = run({ bonus: 36000, annualIncome: 120000 });
    const withDeduction = run({ bonus: 36000, annualIncome: 120000, specialDeductions: 48000 });
    expect(line(withDeduction, '单独计税·合计税额')).toBe(1440);
    expect(line(withDeduction, '并入综合所得·合计税额')).toBe(2280);
    expect(line(withDeduction, '单独计税·合计税额')).toBeLessThan(
      line(without, '单独计税·合计税额'),
    );
    expect(withDeduction.primaryValue).toBe('¥840.00');
  });
});