/**
 * 养老金测算计算器
 *
 * 算法（简化版城镇职工基本养老金）：
 * 基础养老金 = 当地上年度月平均工资 × (1 + 平均缴费指数) ÷ 2 × 缴费年限 × 1%
 * 个人账户养老金 = 个人账户余额 ÷ 计发月数
 * 合计 = 基础养老金 + 个人账户养老金
 */
import type { CalcOutcome, PensionInput } from '../../types';
import { PENSION_MONTHS } from '../../data/policies';
import { formatMoney } from '../format';

export function calcPension(input: PensionInput): CalcOutcome {
  const notes: string[] = [
    '按城镇职工基本养老金简化公式测算，未考虑过渡性养老金、视同缴费年限、历年工资增长与调整机制。',
    '数据来源：mp-20261022-ai-delayed-retirement.html、mp-20261017-ai-pension-three-tier-gap.html',
  ];

  if (input.localAverageWage <= 0 || input.contributionYears <= 0) {
    return {
      primaryLabel: '预计月养老金',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的当地平均工资与缴费年限。', ...notes],
    };
  }

  const base =
    (input.localAverageWage * (1 + input.contributionIndex) * input.contributionYears * 0.01) / 2;
  const months = PENSION_MONTHS[input.retirementAge] ?? 139;
  const account = Math.max(0, input.accountBalance) / months;
  const total = base + account;
  const replacementRate = (total / input.localAverageWage) * 100;

  return {
    primaryLabel: '预计月养老金',
    primaryValue: formatMoney(total),
    lines: [
      { label: '退休年龄', value: `${input.retirementAge} 岁` },
      { label: '计发月数', value: `${months} 个月` },
      { label: '累计缴费年限', value: `${input.contributionYears} 年` },
      { label: '平均缴费指数', value: input.contributionIndex.toFixed(2) },
      { label: '当地月平均工资', value: formatMoney(input.localAverageWage) },
      { label: '基础养老金', value: formatMoney(base), hint: '统筹基金支付' },
      { label: '个人账户养老金', value: formatMoney(account), hint: `账户余额 ${formatMoney(input.accountBalance)}` },
      { label: '合计月养老金', value: formatMoney(total), highlight: true },
      { label: '替代率', value: `${replacementRate.toFixed(1)}%`, hint: '占当地平均工资比例' },
    ],
    notes,
  };
}
