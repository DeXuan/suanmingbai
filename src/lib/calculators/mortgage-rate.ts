/**
 * 房贷利率转换计算器（LPR + 基点）
 *
 * 新执行利率 = 5 年期以上 LPR(%) + 基点 ÷ 100（1 基点 = 0.01 个百分点）
 * 以剩余本金 P、剩余期数 n、月利率 r = 年利率 ÷ 12 重算等额本息月供：
 *   M = P × r × (1+r)^n ÷ ((1+r)^n − 1)
 * 输出月供差与剩余期限内的总利息差，假设剩余期限内利率不变。
 * 重定价日只决定新利率生效时点，不改变本次测算口径。
 */
import type { CalcOutcome, MortgageRateInput } from '../../types';
import { MORTGAGE_RATE_POLICY } from '../../data/policies';
import { formatMoney, formatNumber, formatPercent } from '../format';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function monthlyPayment(principal: number, monthlyRate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  if (monthlyRate === 0) return principal / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}

export function calcMortgageRate(input: MortgageRateInput): CalcOutcome {
  const policy = MORTGAGE_RATE_POLICY;
  const notes: string[] = [
    policy.note,
    policy.lprNote,
    '数据来源：' + policy.source,
  ];

  const valid =
    input.remainingPrincipal > 0 &&
    input.remainingMonths > 0 &&
    input.oldRate >= 0 &&
    input.lpr >= 0;

  if (!valid) {
    return {
      primaryLabel: '转换后月供变化',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的剩余本金与剩余期数，原利率与 LPR 不能为负。', ...notes],
    };
  }

  const principal = input.remainingPrincipal;
  const months = Math.max(1, Math.round(input.remainingMonths));
  const oldRate = input.oldRate;
  const newRate = input.lpr + input.points * policy.pointUnit;

  if (newRate < 0) {
    return {
      primaryLabel: '转换后月供变化',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['LPR 加点后新利率不能为负，请检查基点输入。', ...notes],
    };
  }

  const oldMonthly = round2(monthlyPayment(principal, oldRate / 100 / 12, months));
  const newMonthly = round2(monthlyPayment(principal, newRate / 100 / 12, months));
  const oldInterest = round2(Math.max(0, oldMonthly * months - principal));
  const newInterest = round2(Math.max(0, newMonthly * months - principal));

  const monthlyDiff = round2(newMonthly - oldMonthly);
  const interestDiff = round2(newInterest - oldInterest);
  const rateDiff = round2(newRate - oldRate);

  let primaryLabel = '转换后月供不变';
  if (monthlyDiff < 0) primaryLabel = '转换后每月少还';
  if (monthlyDiff > 0) primaryLabel = '转换后每月多还';

  return {
    primaryLabel,
    primaryValue: formatMoney(Math.abs(monthlyDiff)),
    lines: [
      { label: '剩余本金', value: formatMoney(principal) },
      { label: '剩余期数', value: `${months} 个月` },
      { label: '原执行利率', value: formatPercent(oldRate, 2) },
      { label: '5 年期以上 LPR', value: formatPercent(input.lpr, 2), hint: '每月 20 日公布，以最新值为准' },
      {
        label: '加点',
        value: `${formatNumber(input.points, 0)} 个基点`,
        hint: `折算 ${formatNumber(input.points * policy.pointUnit, 2)} 个百分点`,
      },
      { label: '新执行利率', value: formatPercent(newRate, 2), highlight: true },
      {
        label: '利率变动',
        value: `${rateDiff > 0 ? '+' : ''}${formatNumber(rateDiff, 2)} 个百分点`,
      },
      { label: '原月供', value: formatMoney(oldMonthly) },
      { label: '新月供', value: formatMoney(newMonthly), highlight: true },
      {
        label: '月供差额',
        value: formatMoney(Math.abs(monthlyDiff)),
        hint: monthlyDiff < 0 ? '每月少还' : monthlyDiff > 0 ? '每月多还' : '无变化',
      },
      { label: '原剩余总利息', value: formatMoney(oldInterest) },
      { label: '新剩余总利息', value: formatMoney(newInterest) },
      {
        label: '总利息差额',
        value: formatMoney(Math.abs(interestDiff)),
        highlight: true,
        hint: interestDiff < 0 ? '剩余期限内少付利息' : interestDiff > 0 ? '剩余期限内多付利息' : '无变化',
      },
    ],
    notes,
  };
}