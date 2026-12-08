/**
 * 国补到手价计算器
 *
 * 家电 6 类：按售价 15% 补贴，单件上限 1500 元，要求一级能效；
 * 数码 4 类：按售价 15% 补贴，单件上限 500 元，单价不超 6000 元。
 */
import type { CalcOutcome, SubsidyInput } from '../../types';
import { SUBSIDY_RULES } from '../../data/policies';
import { formatMoney } from '../format';

export function calcSubsidy(input: SubsidyInput): CalcOutcome {
  const rule = SUBSIDY_RULES[input.category];
  const notes: string[] = [
    '补贴规则为 2026 年样例口径，各地执行细则与截止时间可能不同，以官方发布为准。',
    '数据来源：mp-20261012-ai-guobu-1111-calc.html、mp-20261008-ai-phone-buy-guide.html',
  ];

  if (!rule) {
    return { primaryLabel: '补贴金额', primaryValue: '¥0.00', lines: [], notes: ['未知品类。', ...notes] };
  }

  const reasons: string[] = [];
  let subsidy = 0;

  if (input.price <= 0) {
    reasons.push('请输入大于 0 的商品售价。');
  } else if (rule.priceLimit > 0 && input.price > rule.priceLimit) {
    reasons.push(`该品类要求单价不超过 ${formatMoney(rule.priceLimit)}，当前售价超出，不享受补贴。`);
  } else if (rule.requireFirstLevel && !input.firstLevelEnergy) {
    reasons.push('家电类补贴要求一级能效或水效，当前选择不满足。');
  } else {
    subsidy = Math.min(input.price * rule.rate, rule.maxAmount);
  }

  return {
    primaryLabel: '预计补贴',
    primaryValue: formatMoney(subsidy),
    lines: [
      { label: '商品品类', value: rule.label },
      { label: '商品售价', value: formatMoney(input.price) },
      { label: '补贴比例', value: `${(rule.rate * 100).toFixed(0)}%` },
      { label: '单件上限', value: formatMoney(rule.maxAmount) },
      ...(rule.priceLimit > 0 ? [{ label: '单价门槛', value: `≤ ${formatMoney(rule.priceLimit)}` }] : []),
      ...(rule.requireFirstLevel
        ? [{ label: '能效要求', value: input.firstLevelEnergy ? '一级 ✓' : '非一级 ✗' }]
        : []),
      { label: '补贴金额', value: formatMoney(subsidy), highlight: true },
      { label: '到手价', value: formatMoney(Math.max(0, input.price - subsidy)), highlight: true },
    ],
    notes: [...reasons, ...notes],
  };
}
