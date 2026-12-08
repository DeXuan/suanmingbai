/**
 * 年终奖计税计算器
 *
 * 单独计税：应纳税额 = 年终奖 × 适用税率 − 速算扣除数，
 * 税率按「年终奖 ÷ 12」查月度税率表。
 * 并入综合所得：年终奖并入全年综合所得，按年度税率表计税。
 * 两种方案比较总税负，给出推荐。
 */
import type { CalcOutcome, YearEndBonusInput } from '../../types';
import { BASIC_DEDUCTION, BONUS_MONTHLY_BRACKETS } from '../../data/policies';
import { formatMoney, formatNumber, formatPercent } from '../format';
import { calcAnnualTax } from './income-tax';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

interface BonusTax {
  monthlyBase: number;
  rate: number;
  deduct: number;
  tax: number;
}

function calcSeparateBonusTax(bonus: number): BonusTax {
  const monthlyBase = bonus / 12;
  const bracket =
    BONUS_MONTHLY_BRACKETS.find((item) => monthlyBase <= item.limit) ??
    BONUS_MONTHLY_BRACKETS[BONUS_MONTHLY_BRACKETS.length - 1];
  const tax = round2(Math.max(0, bonus * bracket.rate - bracket.deduct));
  return { monthlyBase, rate: bracket.rate, deduct: bracket.deduct, tax };
}

export function calcYearEndBonus(input: YearEndBonusInput): CalcOutcome {
  const notes: string[] = [
    '单独计税：年终奖 × 适用税率 − 速算扣除数，税率按年终奖 ÷ 12 查月度税率表。',
    '并入综合所得：年终奖与全年工资合并，扣除 6 万元基本减除费用及各项扣除后按年度税率表计税。',
    '年终奖单独计税政策一年只能使用一次，两种方案只能二选一。数据来源：mp-20261011-ai-year-end-bonus.html',
  ];

  if (input.bonus < 0 || input.annualIncome < 0) {
    return {
      primaryLabel: '年终奖税额',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['年终奖与年度收入不能为负数。', ...notes],
    };
  }

  if (input.bonus === 0) {
    return {
      primaryLabel: '年终奖税额',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['年终奖为 0，无需比较计税方案。', ...notes],
    };
  }

  const deductions =
    BASIC_DEDUCTION +
    Math.max(0, input.socialInsurance) +
    Math.max(0, input.specialDeductions) +
    Math.max(0, input.otherDeductions);

  // 方案一：年终奖单独计税，工资部分按年度税率表
  const annualTaxable = Math.max(0, input.annualIncome - deductions);
  const annualTax = round2(calcAnnualTax(annualTaxable));
  const bonusPart = calcSeparateBonusTax(input.bonus);
  const separateTotal = round2(annualTax + bonusPart.tax);

  // 方案二：年终奖并入综合所得
  const combinedTaxable = Math.max(0, input.annualIncome + input.bonus - deductions);
  const combinedTotal = round2(calcAnnualTax(combinedTaxable));

  // diff > 0 表示并入更贵，单独计税更省
  const diff = round2(combinedTotal - separateTotal);
  let primaryLabel = '两种方案税负相同';
  if (diff > 0) primaryLabel = '推荐：年终奖单独计税（少缴）';
  if (diff < 0) primaryLabel = '推荐：并入综合所得（少缴）';

  return {
    primaryLabel,
    primaryValue: formatMoney(Math.abs(diff)),
    lines: [
      { label: '全年一次性奖金', value: formatMoney(input.bonus) },
      {
        label: '年终奖 ÷ 12（查表基数）',
        value: formatNumber(bonusPart.monthlyBase, 2),
      },
      { label: '单独计税·适用税率', value: formatPercent(bonusPart.rate * 100, 0) },
      { label: '单独计税·速算扣除数', value: formatMoney(bonusPart.deduct) },
      { label: '单独计税·年终奖税额', value: formatMoney(bonusPart.tax) },
      {
        label: '单独计税·工资部分税额',
        value: formatMoney(annualTax),
        hint: `工资应纳税所得额 ${formatMoney(annualTaxable)}`,
      },
      { label: '单独计税·合计税额', value: formatMoney(separateTotal), highlight: true },
      {
        label: '并入综合所得·合计税额',
        value: formatMoney(combinedTotal),
        highlight: true,
        hint: `合并后应纳税所得额 ${formatMoney(combinedTaxable)}`,
      },
      {
        label: '两种方案差额',
        value: formatMoney(Math.abs(diff)),
        hint: diff >= 0 ? '单独计税更少' : '并入综合所得更少',
      },
      {
        label: '推荐方案',
        value: diff > 0 ? '单独计税' : diff < 0 ? '并入综合所得' : '两者相同',
        highlight: true,
      },
    ],
    notes,
  };
}