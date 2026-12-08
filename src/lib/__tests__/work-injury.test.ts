import { describe, it, expect } from 'vitest';
import { calcWorkInjury } from '../calculators/work-injury';
import type { CalcOutcome, WorkInjuryInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<WorkInjuryInput> = {}): CalcOutcome {
  return calcWorkInjury({
    disabilityLevel: 10,
    monthlyWage: 8000,
    socialAverageWage: 8000,
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

function text(outcome: CalcOutcome, label: string): string {
  return outcome.lines.find((item) => item.label === label)?.value ?? '';
}

describe('工伤赔偿（一次性伤残补助金）', () => {
  it('核算一：10 级伤残、本人工资 = 社平 8000 → 8000×7 = 56000', () => {
    // 10 级对应 7 个月；本人工资 8000 恰在社平 60%~300% 区间内
    // 补助金 = 8000 × 7 = 56000
    const r = run({ disabilityLevel: 10, monthlyWage: 8000, socialAverageWage: 8000 });
    expect(line(r, '计发月数')).toBe(7);
    expect(line(r, '计发用本人工资')).toBe(8000);
    expect(line(r, '一次性伤残补助金')).toBe(56000);
    expect(r.primaryValue).toBe('¥56,000.00');
  });

  it('核算二：1 级伤残 27 个月，8000×27 = 216000', () => {
    // 1 级对应 27 个月；8000 × 27 = 216000
    const r = run({ disabilityLevel: 1, monthlyWage: 8000, socialAverageWage: 8000 });
    expect(line(r, '计发月数')).toBe(27);
    expect(line(r, '一次性伤残补助金')).toBe(216000);
  });

  it('核算三：本人工资 4000 低于社平 60%（4800），按保底 4800×9 = 43200', () => {
    // 社平 8000 → 保底 8000×60% = 4800、封顶 8000×300% = 24000
    // 本人 4000 < 4800，计发用 4800；9 级 9 个月 → 4800 × 9 = 43200
    const r = run({ disabilityLevel: 9, monthlyWage: 4000, socialAverageWage: 8000 });
    expect(line(r, '保底标准（社平 60%）')).toBe(4800);
    expect(line(r, '封顶标准（社平 300%）')).toBe(24000);
    expect(line(r, '计发用本人工资')).toBe(4800);
    expect(line(r, '一次性伤残补助金')).toBe(43200);
    expect(r.lines.find((item) => item.label === '计发用本人工资')?.hint).toContain('保底');
  });

  it('核算四：本人工资 30000 高于社平 300%（24000），按封顶 24000×18 = 432000', () => {
    // 本人 30000 > 封顶 24000，计发用 24000；5 级 18 个月 → 24000 × 18 = 432000
    const r = run({ disabilityLevel: 5, monthlyWage: 30000, socialAverageWage: 8000 });
    expect(line(r, '计发用本人工资')).toBe(24000);
    expect(line(r, '一次性伤残补助金')).toBe(432000);
    expect(r.lines.find((item) => item.label === '计发用本人工资')?.hint).toContain('封顶');
  });

  it('核算五：6 级 16 个月，本人工资 10000、社平 8000（在区间内）→ 160000', () => {
    // 10000 在 4800~24000 之间，不封顶不保底；16 × 10000 = 160000
    const r = run({ disabilityLevel: 6, monthlyWage: 10000, socialAverageWage: 8000 });
    expect(line(r, '计发月数')).toBe(16);
    expect(line(r, '一次性伤残补助金')).toBe(160000);
    expect(r.lines.find((item) => item.label === '计发用本人工资')?.hint).toContain('未触及');
  });

  it('1~10 级月数表完整正确', () => {
    const expected: Record<number, number> = { 1: 27, 2: 25, 3: 23, 4: 21, 5: 18, 6: 16, 7: 13, 8: 11, 9: 9, 10: 7 };
    for (const [level, months] of Object.entries(expected)) {
      const r = run({ disabilityLevel: Number(level) as WorkInjuryInput['disabilityLevel'] });
      expect(line(r, '计发月数')).toBe(months);
    }
  });

  it('恰好等于保底线（60%）时按本人工资计', () => {
    // 4000×60% = 4800，本人 4800 不小于保底 4800 → 用 4800
    const r = run({ disabilityLevel: 10, monthlyWage: 4800, socialAverageWage: 8000 });
    expect(line(r, '计发用本人工资')).toBe(4800);
    expect(line(r, '一次性伤残补助金')).toBe(33600);
  });

  it('输出未计入项目说明', () => {
    const r = run();
    expect(text(r, '未计入项目')).toContain('一次性工伤医疗补助金');
    expect(text(r, '未计入项目')).toContain('一次性伤残就业补助金');
  });

  it('非法输入返回 0', () => {
    expect(run({ monthlyWage: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ socialAverageWage: 0 }).primaryValue).toBe('¥0.00');
    expect(run({ monthlyWage: -1 }).notes[0]).toContain('大于 0');
  });
});