import { describe, it, expect } from 'vitest';
import { calcSettlementPoints } from '../calculators/settlement-points';
import type { CalcOutcome, SettlementPointsInput } from '../../types';
import { parseMoney } from '../snapshot';

function run(overrides: Partial<SettlementPointsInput> = {}): CalcOutcome {
  return calcSettlementPoints({
    age: 35,
    education: 'bachelor',
    socialYears: 0,
    socialBaseTier: 'below-0.8',
    title: 'none',
    taxPaid: 0,
    award: 'none',
    violation: 'none',
    ...overrides,
  });
}

function line(outcome: CalcOutcome, label: string): number {
  return parseMoney(outcome.lines.find((item) => item.label === label)?.value ?? '—');
}

function text(outcome: CalcOutcome, label: string): string {
  return outcome.lines.find((item) => item.label === label)?.value ?? '';
}

describe('落户积分', () => {
  it('核算一：43 岁 + 本科 + 10 年社保 = 120 分，恰好达标', () => {
    // 年龄 30 + 学历 60（与职称 0 取高）+ 社保 10×3 = 30 → 120
    const r = run({ age: 43, education: 'bachelor', socialYears: 10 });
    expect(line(r, '年龄')).toBe(30);
    expect(line(r, '学历')).toBe(60);
    expect(line(r, '社保年限')).toBe(30);
    expect(r.primaryValue).toBe('120 分');
    expect(text(r, '距标准分')).toBe('已达标');
    expect(text(r, '资格状态')).toBe('预计达标');
  });

  it('核算二：50 岁硕士 + 中级职称（取高 100）+ 纳税 25 万 + 市级综合表彰 + 行政拘留', () => {
    // 年龄 5+(56−50)×2 = 17；学历/职称 max(100,100)=100；社保 5×3=15
    // 纳税 floor(250000/100000)=2 → 20；表彰 60；减分 50
    // 合计 17+100+15+20+60−50 = 162
    const r = run({
      age: 50,
      education: 'master',
      socialYears: 5,
      title: 'intermediate',
      taxPaid: 250000,
      award: 'municipal',
      violation: 'administrative',
    });
    expect(line(r, '年龄')).toBe(17);
    expect(line(r, '学历与职称（取高）')).toBe(100);
    expect(line(r, '纳税')).toBe(20);
    expect(line(r, '违法记录减分')).toBe(-50);
    expect(r.primaryValue).toBe('162 分');
    expect(text(r, '距标准分')).toBe('已达标');
  });

  it('核算三：30 岁大专 + 高级职称应取高 140 而非相加', () => {
    // 年龄 30 + max(大专 50, 高级 140)=140 + 社保 0 + 纳税 100 + 表彰 110 = 380
    const r = run({
      age: 30,
      education: 'college',
      socialYears: 0,
      title: 'senior',
      taxPaid: 1000000,
      award: 'provincial',
    });
    expect(line(r, '职称/技能等级')).toBe(140);
    expect(line(r, '学历与职称（取高）')).toBe(140);
    expect(line(r, '纳税')).toBe(100);
    expect(line(r, '表彰奖励')).toBe(110);
    expect(r.primaryValue).toBe('380 分');
  });

  it('核算四：60 岁年龄分 5、总分 115 距标准分 5', () => {
    // 年龄 56–60 周岁固定 5 分；大专 50 + 社保 20×3=60 → 115；120−115 = 5
    const r = run({ age: 60, education: 'college', socialYears: 20 });
    expect(line(r, '年龄')).toBe(5);
    expect(r.primaryValue).toBe('115 分');
    expect(text(r, '距标准分')).toBe('5 分');
    expect(text(r, '资格状态')).toBe('暂未达标');
  });

  it('纳税加分封顶 100，社保按满年取整（9.9 年 = 9 年）', () => {
    // 年龄 30 + max(博士 110, 高级 140)=140 + 社保 9×3=27 + 纳税 100 + 表彰 110 = 407
    const r = run({
      age: 35,
      education: 'doctor',
      socialYears: 9.9,
      title: 'senior',
      taxPaid: 2000000,
      award: 'provincial',
    });
    expect(line(r, '社保年限')).toBe(27);
    expect(line(r, '纳税')).toBe(100);
    expect(r.primaryValue).toBe('407 分');
  });

  it('违法记录从总分中扣减 50 分', () => {
    // 43 岁 30 + 本科 60 + 10 年社保 30 − 行政拘留 50 = 70
    const r = run({
      age: 43,
      education: 'bachelor',
      socialYears: 10,
      violation: 'administrative',
    });
    expect(r.primaryValue).toBe('70 分');
    expect(text(r, '距标准分')).toBe('50 分');
  });

  it('年龄非法返回 0 分', () => {
    const r = run({ age: 0 });
    expect(r.primaryValue).toBe('0 分');
    expect(r.notes[0]).toContain('年龄');
  });

  it('年龄边界：44 岁 29 分、55 岁 7 分、56 岁 5 分、61 岁 0 分', () => {
    // 官方口径：56–60 周岁 5 分，每减少 1 岁加 2 分
    expect(line(run({ age: 44 }), '年龄')).toBe(29);
    expect(line(run({ age: 55 }), '年龄')).toBe(7);
    expect(line(run({ age: 56 }), '年龄')).toBe(5);
    expect(line(run({ age: 61 }), '年龄')).toBe(0);
  });

  it('本科+学士学位 90 分（与本科无学位 60 分区分）', () => {
    // 43 岁 30 + 本科+学士 90 = 120
    const r = run({ age: 43, education: 'bachelorDegree' });
    expect(line(r, '学历')).toBe(90);
    expect(r.primaryValue).toBe('120 分');
  });

  it('学历与职称始终取高：本科 60 + 中级 100 → 100', () => {
    const r = run({ education: 'bachelor', title: 'intermediate' });
    expect(line(r, '学历与职称（取高）')).toBe(100);
  });

  it('社保基数档位：3 倍档 120 分可直接过线', () => {
    // 30 岁 30 + 本科 60 + 社保 0 + 3 倍档 120 = 210
    const r = run({ age: 30, education: 'bachelor', socialBaseTier: '3-plus' });
    expect(line(r, '社保基数')).toBe(120);
    expect(r.primaryValue).toBe('210 分');
  });

  it('社保基数其余档位：0.8-1 倍 25 分、1-2 倍 50 分、2-3 倍 100 分', () => {
    expect(line(run({ socialBaseTier: '0.8-1' }), '社保基数')).toBe(25);
    expect(line(run({ socialBaseTier: '1-2' }), '社保基数')).toBe(50);
    expect(line(run({ socialBaseTier: '2-3' }), '社保基数')).toBe(100);
  });
});
