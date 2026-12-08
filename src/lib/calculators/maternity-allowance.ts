/**
 * 生育津贴计算器
 *
 * 津贴 = 用人单位上年度职工月平均工资 ÷ 30 × 产假天数
 * 产假天数 = 基础产假（国家 98 天 + 地方奖励假，默认 158 天）
 *          + 剖宫产等难产增加 15 天 + 多胞胎每多 1 胎增加 15 天
 * 津贴低于本人产假前工资时，差额由用人单位补足。
 */
import type { CalcLine, CalcOutcome, MaternityAllowanceInput } from '../../types';
import { MATERNITY_ALLOWANCE_POLICY } from '../../data/policies';
import { formatMoney } from '../format';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calcMaternityAllowance(input: MaternityAllowanceInput): CalcOutcome {
  const policy = MATERNITY_ALLOWANCE_POLICY;
  const notes: string[] = [
    policy.note,
    '津贴由生育保险基金支付；若单位未参加生育保险，则按产假前工资标准由单位支付。',
    '数据来源：' + policy.source,
  ];

  if (input.unitAverageWage <= 0 || input.leaveDays <= 0) {
    return {
      primaryLabel: '生育津贴总额',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的单位月平均工资与产假天数。', ...notes],
    };
  }

  const babies = Math.max(1, Math.round(input.babies));
  const cesareanExtra = input.deliveryType === 'cesarean' ? policy.cesareanExtraDays : 0;
  const multiplesExtra = (babies - 1) * policy.multiplesExtraDaysPerBaby;
  const totalDays = input.leaveDays + cesareanExtra + multiplesExtra;

  const dailyWage = input.unitAverageWage / 30;
  const allowance = round2(dailyWage * totalDays);
  const monthlyRate = round2(input.unitAverageWage);

  const selfWage = Math.max(0, input.selfMonthlyWage);
  const selfTotal = round2((selfWage / 30) * totalDays);
  const gap = round2(Math.max(0, selfTotal - allowance));

  const lines: CalcLine[] = [
    { label: '单位上年度职工月平均工资', value: formatMoney(input.unitAverageWage) },
    { label: '日计发基数', value: formatMoney(dailyWage), hint: '月平均工资 ÷ 30' },
    { label: '基础产假天数', value: `${input.leaveDays} 天`, hint: '含地方奖励假，默认 158 天' },
  ];

  if (cesareanExtra > 0) {
    lines.push({ label: '难产增加天数', value: `+${cesareanExtra} 天`, hint: '剖宫产等难产' });
  }
  if (multiplesExtra > 0) {
    lines.push({
      label: '多胞胎增加天数',
      value: `+${multiplesExtra} 天`,
      hint: `${babies} 胎，每多 1 胎 +${policy.multiplesExtraDaysPerBaby} 天`,
    });
  }

  lines.push(
    { label: '产假总天数', value: `${totalDays} 天`, highlight: true },
    {
      label: '津贴总额',
      value: formatMoney(allowance),
      highlight: true,
      hint: `约 ${formatMoney(monthlyRate)}/月`,
    },
  );

  if (selfWage > 0) {
    lines.push(
      { label: '本人产假前月工资', value: formatMoney(selfWage) },
      {
        label: '本人应得工资总额',
        value: formatMoney(selfTotal),
        hint: '按同一产假天数折算',
      },
      {
        label: '单位应补差额',
        value: formatMoney(gap),
        highlight: gap > 0,
        hint: gap > 0 ? '津贴低于本人工资，差额由单位补足' : '津贴不低于本人工资，无需补足',
      },
    );
  }

  return {
    primaryLabel: '生育津贴总额',
    primaryValue: formatMoney(allowance),
    lines,
    notes: [
      ...notes,
      gap > 0
        ? '本次测算津贴低于本人工资，按多数省份口径差额由用人单位补足；具体补足方式以当地生育保险办法为准。'
        : '本次测算津贴不低于本人工资，按多数省份口径无需单位补足；部分省份实行「就高发放」，以当地规定为准。',
      `国家基础产假 ${policy.baseLeaveDays} 天，默认 ${policy.defaultLeaveDays} 天含地方奖励假；各省奖励假天数不同，请按参保地实际天数填写。`,
    ],
  };
}