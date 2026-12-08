/**
 * 失业保险金计算器
 *
 * 按《社会保险法》第四十六条的领取期限分档：
 *   累计缴费满 1 年不足 5 年 → 最长 12 个月
 *   满 5 年不足 10 年        → 最长 18 个月
 *   10 年以上                → 最长 24 个月
 * 总额 = 可领月数 × 当地月标准。
 * 领取期间职工基本医疗保险费由失业保险基金支付，个人不缴费。
 */
import type { CalcOutcome, UnemploymentBenefitInput } from '../../types';
import { UNEMPLOYMENT_BENEFIT_POLICY } from '../../data/policies';
import { formatMoney, formatNumber } from '../format';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calcUnemploymentBenefit(input: UnemploymentBenefitInput): CalcOutcome {
  const policy = UNEMPLOYMENT_BENEFIT_POLICY;
  const notes: string[] = [
    policy.note,
    '领取期限按累计缴费年限确定，重新就业后再次失业的，缴费时间重新计算，领取期限与前次应领未领的合并计算且不超过 24 个月。',
    '数据来源：' + policy.source,
  ];

  if (input.contributionYears < policy.minContributionYears) {
    return {
      primaryLabel: '可领失业金总额',
      primaryValue: '¥0.00',
      lines: [],
      notes: [
        `累计缴费满 ${policy.minContributionYears} 年才符合领取条件，当前 ${formatNumber(Math.max(0, input.contributionYears), 1)} 年不符合领取条件。`,
        ...notes,
      ],
    };
  }

  if (input.monthlyStandard <= 0) {
    return {
      primaryLabel: '可领失业金总额',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的当地月发放标准。', ...notes],
    };
  }

  const tier =
    policy.tiers.find(
      (item) =>
        input.contributionYears >= item.minYears &&
        (item.maxYears === null || input.contributionYears < item.maxYears),
    ) ?? policy.tiers[policy.tiers.length - 1];

  const months = tier.months;
  const total = round2(months * input.monthlyStandard);
  const tierLabel =
    tier.maxYears === null
      ? `${tier.minYears} 年以上`
      : `满 ${tier.minYears} 年不足 ${tier.maxYears} 年`;

  return {
    primaryLabel: '可领失业金总额',
    primaryValue: formatMoney(total),
    lines: [
      { label: '累计缴费年限', value: `${formatNumber(input.contributionYears, 1)} 年` },
      { label: '适用档次', value: tierLabel, highlight: true },
      { label: '最长可领月数', value: `${months} 个月`, highlight: true },
      { label: '当地月标准', value: formatMoney(input.monthlyStandard), hint: '参考值，以当地公布为准' },
      {
        label: '可领失业金总额',
        value: formatMoney(total),
        highlight: true,
        hint: `${months} 个月 × ${formatMoney(input.monthlyStandard)}`,
      },
      {
        label: '领取期间医保',
        value: '由失业保险基金代缴',
        hint: '个人不缴基本医疗保险费',
      },
      {
        label: '月均折算（含医保代缴）',
        value: formatMoney(input.monthlyStandard),
        hint: '医保代缴部分不进入个人现金收入',
      },
    ],
    notes,
  };
}