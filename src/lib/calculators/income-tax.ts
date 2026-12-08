/**
 * 个税汇算计算器
 *
 * 算法：应纳税所得额 = 年收入 − 6 万基本减除 − 三险一金 − 专项附加 − 其他扣除
 * 按七级超额累进税率计算，与已预缴税额比较得出应退/应补。
 */
import type { CalcOutcome, IncomeTaxInput } from '../../types';
import { BASIC_DEDUCTION, INCOME_TAX_BRACKETS } from '../../data/policies';
import { formatMoney } from '../format';

/** 按综合所得年度税率表计算应纳税额（供个税汇算与年终奖并入方案共用） */
export function calcAnnualTax(taxable: number): number {
  if (taxable <= 0) return 0;
  for (const b of INCOME_TAX_BRACKETS) {
    if (taxable <= b.limit) {
      return taxable * b.rate - b.deduct;
    }
  }
  return 0;
}

export function calcIncomeTax(input: IncomeTaxInput): CalcOutcome {
  const notes: string[] = [
    '按居民个人综合所得年度税率表计算，未考虑年终奖单独计税、境外所得抵免等特殊情形。',
    '数据来源：mp-20261101-ai-tax-filing-fusion.html',
  ];

  const taxable = Math.max(
    0,
    input.annualIncome - BASIC_DEDUCTION - input.socialInsurance - input.specialDeductions - input.otherDeductions,
  );
  const tax = calcAnnualTax(taxable);
  const diff = input.prepaidTax - tax;
  const isRefund = diff >= 0;

  return {
    primaryLabel: isRefund ? '预计可退税' : '预计需补税',
    primaryValue: formatMoney(Math.abs(diff)),
    lines: [
      { label: '年度综合所得', value: formatMoney(input.annualIncome) },
      { label: '基本减除费用', value: formatMoney(BASIC_DEDUCTION), hint: '6 万元/年' },
      { label: '三险一金（个人）', value: formatMoney(input.socialInsurance) },
      { label: '专项附加扣除', value: formatMoney(input.specialDeductions) },
      { label: '其他扣除', value: formatMoney(input.otherDeductions), hint: '个人养老金等' },
      { label: '应纳税所得额', value: formatMoney(taxable), highlight: true },
      { label: '应纳税额', value: formatMoney(tax), highlight: true },
      { label: '已预缴税额', value: formatMoney(input.prepaidTax) },
      { label: isRefund ? '应退税额' : '应补税额', value: formatMoney(Math.abs(diff)), highlight: true },
    ],
    notes,
  };
}
