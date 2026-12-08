/**
 * 公积金 / 商贷对比计算器
 *
 * 支持等额本息、等额本金两种还款方式，输出月供、总利息、公积金相对商贷的节省额。
 */
import type { CalcOutcome, HousingFundInput } from '../../types';
import { formatMoney } from '../format';

interface LoanResult {
  monthlyFirst: number;
  monthlyLast: number;
  totalInterest: number;
  totalPayment: number;
}

function calcEqualPayment(principal: number, annualRate: number, months: number): LoanResult {
  const r = annualRate / 100 / 12;
  if (r === 0) {
    const monthly = principal / months;
    return { monthlyFirst: monthly, monthlyLast: monthly, totalInterest: 0, totalPayment: principal };
  }
  const factor = Math.pow(1 + r, months);
  const monthly = (principal * r * factor) / (factor - 1);
  const totalPayment = monthly * months;
  return {
    monthlyFirst: monthly,
    monthlyLast: monthly,
    totalInterest: totalPayment - principal,
    totalPayment,
  };
}

function calcEqualPrincipal(principal: number, annualRate: number, months: number): LoanResult {
  const r = annualRate / 100 / 12;
  const principalPart = principal / months;
  let remaining = principal;
  let totalInterest = 0;
  let first = 0;
  let last = 0;
  for (let i = 0; i < months; i += 1) {
    const interest = remaining * r;
    const pay = principalPart + interest;
    if (i === 0) first = pay;
    if (i === months - 1) last = pay;
    totalInterest += interest;
    remaining -= principalPart;
  }
  return {
    monthlyFirst: first,
    monthlyLast: last,
    totalInterest,
    totalPayment: principal + totalInterest,
  };
}

function runLoan(principal: number, annualRate: number, years: number, method: HousingFundInput['method']): LoanResult {
  const months = Math.round(years * 12);
  return method === 'equal-payment'
    ? calcEqualPayment(principal, annualRate, months)
    : calcEqualPrincipal(principal, annualRate, months);
}

export function calcHousingFund(input: HousingFundInput): CalcOutcome {
  const notes: string[] = [
    '利率为参考值：公积金 2.6%、商贷 3.05%，实际以贷款银行与当地公积金中心当期公布为准。',
    '数据来源：mp-20261015-housing-fund-rate-v2.html',
  ];

  if (input.loanAmount <= 0 || input.years <= 0) {
    return {
      primaryLabel: '每月还款（首月）',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的贷款金额与年限。', ...notes],
    };
  }

  const fund = runLoan(input.loanAmount, input.fundRate, input.years, input.method);
  const commercial = runLoan(input.loanAmount, input.commercialRate, input.years, input.method);
  const interestSaved = commercial.totalInterest - fund.totalInterest;
  const methodLabel = input.method === 'equal-payment' ? '等额本息' : '等额本金';

  return {
    primaryLabel: `每月还款（${methodLabel}·首月）`,
    primaryValue: formatMoney(fund.monthlyFirst),
    lines: [
      { label: '贷款金额', value: formatMoney(input.loanAmount) },
      { label: '贷款年限', value: `${input.years} 年（${input.years * 12} 期）` },
      { label: '公积金利率', value: `${input.fundRate}%` },
      { label: '商贷利率', value: `${input.commercialRate}%` },
      { label: '还款方式', value: methodLabel },
      { label: '公积金·末月还款', value: formatMoney(fund.monthlyLast), hint: input.method === 'equal-payment' ? '等额本息每月相同' : '' },
      { label: '公积金·总利息', value: formatMoney(fund.totalInterest) },
      { label: '公积金·还款总额', value: formatMoney(fund.totalPayment) },
      { label: '商贷·总利息', value: formatMoney(commercial.totalInterest) },
      { label: '公积金节省利息', value: formatMoney(interestSaved), highlight: true },
    ],
    notes,
  };
}
