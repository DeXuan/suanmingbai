import { describe, it, expect } from 'vitest';
import {
  CALCULATOR_LABELS,
  POLICY_CALCULATORS,
  POLICY_REGISTRY_VERSION,
  getCityParamEntries,
  getPolicyParamEntries,
} from '../registry';
import { CITIES } from '../cities';

const EXPECTED_CALCULATORS = [
  'medical',
  'medical-account',
  'long-term-care',
  'pension',
  'maternity-allowance',
  'unemployment-benefit',
  'work-injury',
  'housing-fund',
  'mortgage-prepay',
  'mortgage-rate',
  'housing-fund-withdraw',
  'income-tax',
  'year-end-bonus',
  'settlement-points',
  'subsidy',
];

describe('政策参数注册表 · 全国政策', () => {
  it('条目非空且字段完整', () => {
    const entries = getPolicyParamEntries();
    expect(entries.length).toBeGreaterThan(50);
    for (const item of entries) {
      expect(item.calculator.trim().length).toBeGreaterThan(0);
      expect(item.label.trim().length).toBeGreaterThan(0);
      expect(item.value.trim().length).toBeGreaterThan(0);
      expect(item.source.trim().length).toBeGreaterThan(0);
    }
  });

  it('覆盖全部 15 个计算器', () => {
    const used = new Set(getPolicyParamEntries().map((item) => item.calculator));
    expect([...used].sort()).toEqual([...EXPECTED_CALCULATORS].sort());
    expect(POLICY_CALCULATORS).toHaveLength(15);
    for (const id of EXPECTED_CALCULATORS) {
      expect(CALCULATOR_LABELS[id], id).toBeTruthy();
    }
  });

  it('每个计算器至少有一条来源非空的参数', () => {
    const byCalculator = new Map<string, number>();
    for (const item of getPolicyParamEntries()) {
      byCalculator.set(item.calculator, (byCalculator.get(item.calculator) ?? 0) + 1);
    }
    for (const id of EXPECTED_CALCULATORS) {
      expect(byCalculator.get(id), id).toBeGreaterThan(0);
    }
  });

  it('版本号非空且格式合法', () => {
    expect(POLICY_REGISTRY_VERSION).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
  });
});

describe('政策参数注册表 · 城市参数', () => {
  it('覆盖 10 个城市，且每个城市至少 7 条参数', () => {
    const entries = getCityParamEntries();
    const byCity = new Map<string, number>();
    for (const item of entries) {
      byCity.set(item.calculator, (byCity.get(item.calculator) ?? 0) + 1);
    }
    expect(byCity.size).toBe(10);
    for (const id of Object.keys(CITIES)) {
      expect(byCity.get(id), id).toBeGreaterThanOrEqual(7);
    }
  });

  it('城市条目字段完整、来源非空', () => {
    for (const item of getCityParamEntries()) {
      expect(item.label.trim().length).toBeGreaterThan(0);
      expect(item.value.trim().length).toBeGreaterThan(0);
      expect(item.source.trim().length).toBeGreaterThan(0);
    }
  });

  it('每个城市都包含可信度条目', () => {
    for (const city of Object.values(CITIES)) {
      const found = getCityParamEntries().filter(
        (item) => item.calculator === city.city && item.label === '可信度',
      );
      expect(found, city.city).toHaveLength(1);
      expect(found[0].value).toMatch(/可信|估算/);
    }
  });
});
