/**
 * 房贷提前还款计算器
 *
 * 以等额本息剩余贷款为基准：
 * 原月供 M = P × r × (1+r)^n ÷ ((1+r)^n − 1)
 * 缩期：月供不变，重算期数，节省利息 = 原剩余利息 − 新剩余利息
 * 减月供：期数不变，重算月供，节省利息 = 原剩余利息 − 新剩余利息
 * 净节省 = 节省利息 − 提前还款违约金（违约金 = 提前还款金额 × 比例）
 */
import type { CalcOutcome, MortgagePrepayInput, PrepayStrategy } from '../../types';
import { MORTGAGE_PREPAY_NOTE } from '../../data/policies';
import { formatMoney, formatNumber } from '../format';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function monthlyPayment(principal: number, monthlyRate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0;
  if (monthlyRate === 0) return principal / months;
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
}

/** 月供不变时的新期数（向上取整到整月） */
function shortenTerm(
  principal: number,
  monthlyRate: number,
  monthly: number,
  currentMonths: number,
): number {
  if (principal <= 0) return 0;
  if (monthly <= 0) return currentMonths;
  if (monthlyRate === 0) return Math.min(currentMonths, Math.ceil(principal / monthly));

  const denominator = monthly - principal * monthlyRate;
  if (denominator <= 0) return currentMonths;

  const raw = Math.log(monthly / denominator) / Math.log(1 + monthlyRate);
  const months = Math.ceil(raw - 1e-9);
  return Math.min(currentMonths, Math.max(0, months));
}

interface Scheme {
  label: string;
  months: number;
  monthly: number;
  interest: number;
  saved: number;
  netSaved: number;
}

export function calcMortgagePrepay(input: MortgagePrepayInput): CalcOutcome {
  const notes: string[] = [
    MORTGAGE_PREPAY_NOTE,
    '缩期方案保持月供不变、缩短还款期数；减月供方案保持期数不变、降低月供。节省利息均相对原剩余贷款总利息计算。',
    '数据来源：mp-20261028-ai-prepay-mortgage.html',
  ];

  if (
    input.remainingPrincipal <= 0 ||
    input.remainingMonths <= 0 ||
    input.prepayAmount < 0 ||
    input.annualRate < 0
  ) {
    return {
      primaryLabel: '提前还款可省利息',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的剩余本金与剩余期数，提前还款金额不能为负。', ...notes],
    };
  }

  const principal = input.remainingPrincipal;
  const months = Math.max(1, Math.round(input.remainingMonths));
  const monthlyRate = input.annualRate / 100 / 12;
  const prepay = Math.min(input.prepayAmount, principal);
  const newPrincipal = principal - prepay;

  const baseMonthly = monthlyPayment(principal, monthlyRate, months);
  const baseInterest = Math.max(0, baseMonthly * months - principal);

  const shortMonths = shortenTerm(newPrincipal, monthlyRate, baseMonthly, months);
  const shortInterest = Math.max(0, baseMonthly * shortMonths - newPrincipal);
  const shortSaved = Math.max(0, baseInterest - shortInterest);

  const reducedMonthly = monthlyPayment(newPrincipal, monthlyRate, months);
  const reducedInterest = Math.max(0, reducedMonthly * months - newPrincipal);
  const reducedSaved = Math.max(0, baseInterest - reducedInterest);

  const penaltyRate = Math.max(0, input.penaltyRate || 0);
  const penalty = round2((prepay * penaltyRate) / 100);

  const schemes: Record<PrepayStrategy, Scheme> = {
    'shorten-term': {
      label: '缩期',
      months: shortMonths,
      monthly: baseMonthly,
      interest: shortInterest,
      saved: shortSaved,
      netSaved: round2(shortSaved - penalty),
    },
    'reduce-payment': {
      label: '减月供',
      months,
      monthly: reducedMonthly,
      interest: reducedInterest,
      saved: reducedSaved,
      netSaved: round2(reducedSaved - penalty),
    },
  };
  const selected = schemes[input.strategy];
  const recommended =
    shortSaved > reducedSaved + 0.005
      ? '缩期（月供不变、缩短期限）'
      : reducedSaved > shortSaved + 0.005
        ? '减月供（期限不变、降低月供）'
        : '两者相当';

  return {
    primaryLabel: `提前还款净节省（${selected.label}）`,
    primaryValue: formatMoney(selected.netSaved),
    lines: [
      { label: '剩余本金', value: formatMoney(principal) },
      { label: '剩余期数', value: `${months} 个月` },
      { label: '年利率', value: `${formatNumber(input.annualRate, 2)}%` },
      { label: '本次提前还款', value: formatMoney(prepay), hint: prepay < input.prepayAmount ? '已按剩余本金封顶' : '' },
      { label: '提前还款后本金', value: formatMoney(newPrincipal) },
      { label: '原月供', value: formatMoney(baseMonthly) },
      { label: '原剩余利息', value: formatMoney(baseInterest) },
      {
        label: '违约金',
        value: formatMoney(penalty),
        hint:
          penaltyRate > 0
            ? `提前还款金额 × ${formatNumber(penaltyRate, 2)}%`
            : '未填写违约金比例（按 0 计）',
      },
      {
        label: '缩期·新期数',
        value: `${shortMonths} 个月`,
        hint: shortMonths < months ? `缩短 ${months - shortMonths} 个月` : '期数不变',
      },
      { label: '缩期·新剩余利息', value: formatMoney(shortInterest) },
      { label: '缩期·节省利息', value: formatMoney(shortSaved) },
      {
        label: '缩期·扣除违约金后净节省',
        value: formatMoney(schemes['shorten-term'].netSaved),
        highlight: input.strategy === 'shorten-term',
      },
      { label: '减月供·新月供', value: formatMoney(reducedMonthly) },
      { label: '减月供·新剩余利息', value: formatMoney(reducedInterest) },
      { label: '减月供·节省利息', value: formatMoney(reducedSaved) },
      {
        label: '减月供·扣除违约金后净节省',
        value: formatMoney(schemes['reduce-payment'].netSaved),
        highlight: input.strategy === 'reduce-payment',
      },
      {
        label: '两方案差额',
        value: formatMoney(Math.abs(shortSaved - reducedSaved)),
        hint: '缩期 − 减月供（利息口径）',
      },
      { label: '推荐方案', value: recommended, highlight: true },
    ],
    notes,
  };
}