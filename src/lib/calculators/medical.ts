/**
 * 医保门诊报销计算器
 *
 * 算法：目录内费用先抵扣起付线（年度累计），超出部分按医院等级比例报销，
 * 报销额不超过年度限额的剩余额度。
 */
import type { CalcOutcome, MedicalInput } from '../../types';
import { MEDICAL_POLICIES } from '../../data/policies';
import { formatMoney } from '../format';

export function calcMedical(input: MedicalInput): CalcOutcome {
  const policy = MEDICAL_POLICIES[input.region];
  const notes: string[] = [policy.note, '数据来源：' + policy.source];

  if (input.eligibleAmount <= 0) {
    return {
      primaryLabel: '本次可报销',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的医保目录内费用。', ...notes],
    };
  }

  // 1) 起付线抵扣
  const deductibleRemaining = Math.max(0, policy.deductible - input.accumulatedDeductible);
  const afterDeductible = Math.max(0, input.eligibleAmount - deductibleRemaining);
  const deductibleUsed = Math.min(deductibleRemaining, input.eligibleAmount);

  // 2) 报销比例
  const baseRate = policy.rates[input.level - 1] ?? 0;
  const rate = Math.min(100, baseRate + (input.retired ? policy.retiredBonus : 0));

  // 3) 限额
  const cap = input.retired ? policy.cap.retired : policy.cap.active;
  const capRemaining = Math.max(0, cap - input.usedCap);

  const rawReimburse = (afterDeductible * rate) / 100;
  const reimbursed = Math.min(rawReimburse, capRemaining);
  const selfPay = input.eligibleAmount - reimbursed;
  const capHit = rawReimburse > capRemaining;

  return {
    primaryLabel: '本次可报销',
    primaryValue: formatMoney(reimbursed),
    lines: [
      { label: '医保目录内费用', value: formatMoney(input.eligibleAmount) },
      { label: `起付线（${policy.region}）`, value: formatMoney(policy.deductible), hint: '按年度累计' },
      { label: '本次抵扣起付线', value: formatMoney(deductibleUsed) },
      { label: '进入报销范围', value: formatMoney(afterDeductible) },
      { label: '报销比例', value: `${rate}%`, hint: input.retired ? `含退休 +${policy.retiredBonus} 个百分点` : '' },
      { label: '理论报销额', value: formatMoney(rawReimburse) },
      { label: '年度限额剩余', value: formatMoney(capRemaining), hint: `年度限额 ${formatMoney(cap)}` },
      { label: '本次实际报销', value: formatMoney(reimbursed), highlight: true },
      { label: '个人自付', value: formatMoney(selfPay), highlight: true },
    ],
    notes: capHit ? ['本次报销已触及年度限额上限。', ...notes] : notes,
  };
}
