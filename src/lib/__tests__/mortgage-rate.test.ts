import { describe, it, expect } from 'vitest';
import { calcMortgageRate } from '../calculators/mortgage-rate';
import type { CalcOutcome, MortgageRateInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<MortgageRateInput> = {}): CalcOutcome {
  return calcMortgageRate({
    remainingPrincipal: 1000000,
    remainingMonths: 300,
    oldRate: 4.4,
    lpr: 3.5,
    points: -30,
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

function text(outcome: CalcOutcome, label: string): string {
  return outcome.lines.find((item) => item.label === label)?.value ?? '';
}

describe('房贷利率转换（LPR + 基点）', () => {
  it('核算一：100 万 / 300 期，原 4.4% → LPR 3.5% 减 30 基点 = 3.2%，月供少还 654.93', () => {
    // 原利率 r1 = 4.4%/12 = 0.0036666667，1.0036667^300 = 2.998128
    // 原月供 = 1000000×0.0036667×2.998128 ÷ 1.998128 = 5501.72
    // 原总利息 = 5501.72×300 − 1000000 = 650516.00（按四舍五入后月供累计）
    // 新利率 = 3.5% + (−30×0.01)% = 3.2%，r2 = 0.0026666667，1.0026667^300 = 2.223172
    // 新月供 = 1000000×0.0026667×2.223172 ÷ 1.223172 = 4846.79
    // 月供差 = 4846.79 − 5501.72 = −654.93（少还）
    // 新总利息 = 4846.79×300 − 1000000 = 454037.00；利息差 = 454037 − 650516 = −196479（少付）
    const r = run();
    expect(text(r, '新执行利率')).toBe('3.20%');
    expect(line(r, '原月供')).toBe(5501.72);
    expect(line(r, '新月供')).toBe(4846.79);
    expect(line(r, '月供差额')).toBe(654.93);
    expect(r.primaryLabel).toContain('少还');
    expect(r.primaryValue).toBe('¥654.93');
    expect(line(r, '原剩余总利息')).toBe(650516);
    expect(line(r, '新剩余总利息')).toBe(454037);
    expect(line(r, '总利息差额')).toBe(196479);
  });

  it('核算二：60 万 / 360 期，原 3.0% → LPR 3.5% 加 20 基点 = 3.7%，月供多还 232.08', () => {
    // 原利率 3.0%，r1 = 0.0025，1.0025^360 = 2.456842
    // 原月供 = 600000×0.0025×2.456842 ÷ 1.456842 = 2529.62；总利息 = 2529.62×360 − 600000 = 310663.20
    // 新利率 3.7%，r2 = 0.0030833333，1.0030833^360 = 3.029181
    // 新月供 = 600000×0.0030833×3.029181 ÷ 2.029181 = 2761.70
    // 月供差 = +232.08；新总利息 = 2761.70×360 − 600000 = 394212.00 → 多付 83548.80
    const r = run({
      remainingPrincipal: 600000,
      remainingMonths: 360,
      oldRate: 3,
      lpr: 3.5,
      points: 20,
    });
    expect(text(r, '新执行利率')).toBe('3.70%');
    expect(line(r, '原月供')).toBe(2529.62);
    expect(line(r, '新月供')).toBe(2761.7);
    expect(line(r, '月供差额')).toBe(232.08);
    expect(r.primaryLabel).toContain('多还');
    expect(line(r, '总利息差额')).toBe(83548.8);
  });

  it('核算三：30 万 / 180 期，原 4.9% → 3.5% 减 80 基点 = 2.7%，月供少还 328.05', () => {
    // 原利率 4.9%，r1 = 0.0040833，1.0040833^180 = 2.082363
    // 原月供 = 300000×0.0040833×2.082363 ÷ 1.082363 = 2356.78；总利息 = 124220.40
    // 新利率 2.7%，r2 = 0.00225，1.00225^180 = 1.498621
    // 新月供 = 300000×0.00225×1.498621 ÷ 0.498621 = 2028.73
    // 月供差 = −328.05；新总利息 = 2028.73×180 − 300000 = 65171.40 → 少付 59049.00
    const r = run({
      remainingPrincipal: 300000,
      remainingMonths: 180,
      oldRate: 4.9,
      lpr: 3.5,
      points: -80,
    });
    expect(text(r, '新执行利率')).toBe('2.70%');
    expect(line(r, '原月供')).toBe(2356.78);
    expect(line(r, '新月供')).toBe(2028.73);
    expect(line(r, '月供差额')).toBe(328.05);
    expect(line(r, '总利息差额')).toBe(59049);
  });

  it('核算四：LPR 与基点不变时月供与利息零变化', () => {
    // 原利率 4.05% = 3.5% + 55 基点 → 新利率仍为 4.05%
    const r = run({ remainingPrincipal: 500000, remainingMonths: 240, oldRate: 4.05, lpr: 3.5, points: 55 });
    expect(text(r, '新执行利率')).toBe('4.05%');
    expect(line(r, '月供差额')).toBe(0);
    expect(line(r, '总利息差额')).toBe(0);
    expect(r.primaryLabel).toContain('不变');
    expect(r.primaryValue).toBe('¥0.00');
  });

  it('零利率 12 万 / 120 期时月供 1000、利息为 0', () => {
    const r = run({ remainingPrincipal: 120000, remainingMonths: 120, oldRate: 0, lpr: 0, points: 0 });
    expect(line(r, '原月供')).toBe(1000);
    expect(line(r, '新月供')).toBe(1000);
    expect(line(r, '原剩余总利息')).toBe(0);
    expect(r.primaryValue).toBe('¥0.00');
  });

  it('负基点使新利率低于原利率时按少还方向输出', () => {
    const r = run({ remainingPrincipal: 800000, remainingMonths: 240, oldRate: 4.2, lpr: 3.6, points: -20 });
    // 新利率 3.6% − 0.2% = 3.4%，月供 4932.57 → 4598.67
    expect(text(r, '新执行利率')).toBe('3.40%');
    expect(line(r, '原月供')).toBe(4932.57);
    expect(line(r, '新月供')).toBe(4598.67);
    expect(r.lines.find((item) => item.label === '月供差额')?.hint).toContain('少还');
  });

  it('负利率输入被拒绝', () => {
    const r = run({ lpr: 1, points: -200 });
    expect(r.primaryValue).toBe('¥0.00');
    expect(r.notes[0]).toContain('不能为负');
  });

  it('剩余本金或期数非法返回 0', () => {
    expect(run({ remainingPrincipal: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ remainingMonths: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ oldRate: -1 }).primaryValue).toBe('¥0.00');
  });

  it('口径说明包含「假设剩余期限内利率不变」与重定价日说明', () => {
    const r = run();
    const joined = r.notes.join(' ');
    expect(joined).toContain('假设剩余期限内利率不变');
    expect(joined).toContain('重定价日');
  });
});