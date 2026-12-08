import { describe, it, expect } from 'vitest';
import { calcMedical } from '../calculators/medical';
import { calcHousingFund } from '../calculators/housing-fund';
import { calcIncomeTax } from '../calculators/income-tax';
import { calcSubsidy } from '../calculators/subsidy';
import { calcPension } from '../calculators/pension';
import { formatMoney } from '../format';

describe('医保门诊报销', () => {
  it('起付线未满时全额自费', () => {
    const r = calcMedical({
      region: 'jiangxi',
      level: 1,
      eligibleAmount: 150,
      accumulatedDeductible: 0,
      usedCap: 0,
      retired: false,
    });
    expect(r.primaryValue).toBe('¥0.00');
  });

  it('累计跨过起付线后按比例报销', () => {
    // 已累计 200，起付线 300，剩 100；本次 500，抵扣 100 后 400 按 85%
    const r = calcMedical({
      region: 'jiangxi',
      level: 1,
      eligibleAmount: 500,
      accumulatedDeductible: 200,
      usedCap: 0,
      retired: false,
    });
    expect(r.primaryValue).toBe(formatMoney(340));
  });

  it('触及年度限额时封顶', () => {
    const r = calcMedical({
      region: 'jiangxi',
      level: 1,
      eligibleAmount: 10000,
      accumulatedDeductible: 300,
      usedCap: 1900,
      retired: false,
    });
    // 理论 10000*85%=8500，但剩余限额仅 100
    expect(r.primaryValue).toBe(formatMoney(100));
  });

  it('退休人员比例上浮', () => {
    const active = calcMedical({
      region: 'jiangxi', level: 3, eligibleAmount: 1000, accumulatedDeductible: 300, usedCap: 0, retired: false,
    });
    const retired = calcMedical({
      region: 'jiangxi', level: 3, eligibleAmount: 1000, accumulatedDeductible: 300, usedCap: 0, retired: true,
    });
    expect(retired.primaryValue).not.toBe(active.primaryValue);
  });

  it('上海自负段 500 元', () => {
    const r = calcMedical({
      region: 'shanghai', level: 1, eligibleAmount: 400, accumulatedDeductible: 0, usedCap: 0, retired: false,
    });
    expect(r.primaryValue).toBe('¥0.00');
  });

  it('零/负数输入返回 0', () => {
    expect(calcMedical({ region: 'jiangxi', level: 1, eligibleAmount: 0, accumulatedDeductible: 0, usedCap: 0, retired: false }).primaryValue).toBe('¥0.00');
    expect(calcMedical({ region: 'jiangxi', level: 1, eligibleAmount: -100, accumulatedDeductible: 0, usedCap: 0, retired: false }).primaryValue).toBe('¥0.00');
  });
});

describe('公积金贷款', () => {
  it('等额本息月供计算', () => {
    // 100 万，30 年，2.6%
    const r = calcHousingFund({
      loanAmount: 1000000, years: 30, fundRate: 2.6, commercialRate: 3.05, method: 'equal-payment',
    });
    // 独立验算：P*r*(1+r)^n / ((1+r)^n-1) = 4003.40
    expect(r.primaryValue).toBe(formatMoney(4003.4));
  });

  it('等额本金首月更高、末月更低', () => {
    const r = calcHousingFund({
      loanAmount: 1000000, years: 30, fundRate: 2.6, commercialRate: 3.05, method: 'equal-principal',
    });
    const first = parseFloat(r.primaryValue.replace(/[¥,]/g, ''));
    const lastLine = r.lines.find((l) => l.label.includes('末月'));
    const last = parseFloat((lastLine?.value ?? '0').replace(/[¥,]/g, ''));
    expect(first).toBeGreaterThan(last);
  });

  it('公积金总利息低于商贷', () => {
    const r = calcHousingFund({
      loanAmount: 1000000, years: 30, fundRate: 2.6, commercialRate: 3.05, method: 'equal-payment',
    });
    const savedLine = r.lines.find((l) => l.label.includes('节省'));
    const saved = parseFloat((savedLine?.value ?? '0').replace(/[¥,]/g, ''));
    expect(saved).toBeGreaterThan(0);
  });

  it('0 利率不崩', () => {
    const r = calcHousingFund({
      loanAmount: 120000, years: 10, fundRate: 0, commercialRate: 0, method: 'equal-payment',
    });
    expect(r.primaryValue).toBe(formatMoney(1000));
  });

  it('非法输入返回 0', () => {
    expect(calcHousingFund({ loanAmount: 0, years: 30, fundRate: 2.6, commercialRate: 3.05, method: 'equal-payment' }).primaryValue).toBe('¥0.00');
  });
});

describe('个税汇算', () => {
  it('年收入 10 万无附加扣除', () => {
    const r = calcIncomeTax({
      annualIncome: 100000, socialInsurance: 0, specialDeductions: 0, otherDeductions: 0, prepaidTax: 0,
    });
    // 应纳税所得 40000，税率 10%，速算扣除 2520 → 40000*0.1-2520 = 1480
    expect(r.primaryValue).toBe(formatMoney(1480));
  });

  it('有专项附加扣除可降低税负', () => {
    const a = calcIncomeTax({ annualIncome: 200000, socialInsurance: 0, specialDeductions: 0, otherDeductions: 0, prepaidTax: 0 });
    const b = calcIncomeTax({ annualIncome: 200000, socialInsurance: 0, specialDeductions: 48000, otherDeductions: 0, prepaidTax: 0 });
    const va = parseFloat(a.primaryValue.replace(/[¥,]/g, ''));
    const vb = parseFloat(b.primaryValue.replace(/[¥,]/g, ''));
    expect(vb).toBeLessThan(va);
  });

  it('已预缴大于应纳为退税', () => {
    const r = calcIncomeTax({
      annualIncome: 120000, socialInsurance: 20000, specialDeductions: 12000, otherDeductions: 12000, prepaidTax: 5000,
    });
    expect(r.primaryLabel).toContain('退税');
  });

  it('低收入免税', () => {
    const r = calcIncomeTax({ annualIncome: 50000, socialInsurance: 0, specialDeductions: 0, otherDeductions: 0, prepaidTax: 0 });
    expect(r.lines.find((l) => l.label === '应纳税额')?.value).toBe(formatMoney(0));
  });

  it('高收入触及 45% 档', () => {
    const r = calcIncomeTax({ annualIncome: 2000000, socialInsurance: 0, specialDeductions: 0, otherDeductions: 0, prepaidTax: 0 });
    const taxLine = r.lines.find((l) => l.label === '应纳税额');
    const tax = parseFloat((taxLine?.value ?? '0').replace(/[¥,]/g, ''));
    expect(tax).toBeGreaterThan(600000);
  });
});

describe('国补到手价', () => {
  it('家电一级能效满额 1500', () => {
    const r = calcSubsidy({ category: 'fridge', price: 20000, firstLevelEnergy: true });
    expect(r.primaryValue).toBe(formatMoney(1500));
  });

  it('家电非一级能效无补贴', () => {
    const r = calcSubsidy({ category: 'fridge', price: 5000, firstLevelEnergy: false });
    expect(r.primaryValue).toBe(formatMoney(0));
  });

  it('手机超 6000 无补贴', () => {
    const r = calcSubsidy({ category: 'phone', price: 6999, firstLevelEnergy: false });
    expect(r.primaryValue).toBe(formatMoney(0));
  });

  it('手机 5000 补 500 封顶', () => {
    const r = calcSubsidy({ category: 'phone', price: 5000, firstLevelEnergy: false });
    expect(r.primaryValue).toBe(formatMoney(500));
  });

  it('小额按 15%', () => {
    const r = calcSubsidy({ category: 'phone', price: 2000, firstLevelEnergy: false });
    expect(r.primaryValue).toBe(formatMoney(300));
  });
});

describe('养老金测算', () => {
  it('60 岁退休计发 139 个月', () => {
    const r = calcPension({
      retirementAge: 60, contributionYears: 30, contributionIndex: 1.0, localAverageWage: 8000, accountBalance: 139000,
    });
    // 基础 = 8000*(1+1)/2*30*1% = 2400；账户 = 139000/139 = 1000 → 3400
    expect(r.primaryValue).toBe(formatMoney(3400));
  });

  it('缴费年限越长养老金越高', () => {
    const a = calcPension({ retirementAge: 60, contributionYears: 20, contributionIndex: 1, localAverageWage: 8000, accountBalance: 100000 });
    const b = calcPension({ retirementAge: 60, contributionYears: 35, contributionIndex: 1, localAverageWage: 8000, accountBalance: 100000 });
    const va = parseFloat(a.primaryValue.replace(/[¥,]/g, ''));
    const vb = parseFloat(b.primaryValue.replace(/[¥,]/g, ''));
    expect(vb).toBeGreaterThan(va);
  });

  it('缴费指数高养老金高', () => {
    const a = calcPension({ retirementAge: 60, contributionYears: 30, contributionIndex: 0.6, localAverageWage: 8000, accountBalance: 100000 });
    const b = calcPension({ retirementAge: 60, contributionYears: 30, contributionIndex: 3.0, localAverageWage: 8000, accountBalance: 100000 });
    expect(parseFloat(b.primaryValue.replace(/[¥,]/g, ''))).toBeGreaterThan(parseFloat(a.primaryValue.replace(/[¥,]/g, '')));
  });

  it('非法输入返回 0', () => {
    expect(calcPension({ retirementAge: 60, contributionYears: 0, contributionIndex: 1, localAverageWage: 8000, accountBalance: 0 }).primaryValue).toBe('¥0.00');
  });
});

describe('格式化', () => {
  it('金额千分位与两位小数', () => {
    expect(formatMoney(1234.5)).toBe('¥1,234.50');
    expect(formatMoney(0)).toBe('¥0.00');
    expect(formatMoney(NaN)).toBe('¥0.00');
  });
});
