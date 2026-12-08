/**
 * 工伤赔偿计算器（一次性伤残补助金）
 *
 * 一次性伤残补助金 = 本人工资 × 月数
 * 1~10 级对应 27/25/23/21/18/16/13/11/9/7 个月（《工伤保险条例》第三十五至三十七条）
 * 本人工资 = 受伤前 12 个月平均月缴费工资，按统筹地区职工平均工资
 * 60% 保底、300% 封顶（第六十四条）。
 */
import type { CalcOutcome, DisabilityLevel, WorkInjuryInput } from '../../types';
import { WORK_INJURY_POLICY } from '../../data/policies';
import { formatMoney, formatPercent } from '../format';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calcWorkInjury(input: WorkInjuryInput): CalcOutcome {
  const policy = WORK_INJURY_POLICY;
  const notes: string[] = [
    policy.note,
    '一次性工伤医疗补助金与一次性伤残就业补助金由各省自行规定标准（通常按本人工资或当地社平工资的若干个月计发），本测算未计入。',
    '数据来源：' + policy.source,
  ];

  const level = Math.min(10, Math.max(1, Math.round(input.disabilityLevel))) as DisabilityLevel;

  if (input.monthlyWage <= 0 || input.socialAverageWage <= 0) {
    return {
      primaryLabel: '一次性伤残补助金',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的本人工资与统筹地区上年度职工月平均工资。', ...notes],
    };
  }

  const months = policy.monthRatios[level];
  const floor = round2(input.socialAverageWage * policy.wageFloorRatio);
  const ceiling = round2(input.socialAverageWage * policy.wageCeilingRatio);
  const capped = round2(Math.min(ceiling, Math.max(floor, input.monthlyWage)));
  const benefit = round2(capped * months);

  let capLabel = '未触及上下限';
  if (input.monthlyWage < floor) capLabel = `低于社平 ${formatPercent(policy.wageFloorRatio * 100, 0)}，按保底计`;
  if (input.monthlyWage > ceiling) capLabel = `高于社平 ${formatPercent(policy.wageCeilingRatio * 100, 0)}，按封顶计`;

  return {
    primaryLabel: '一次性伤残补助金',
    primaryValue: formatMoney(benefit),
    lines: [
      { label: '伤残等级', value: `${level} 级`, highlight: true },
      { label: '计发月数', value: `${months} 个月`, hint: '《工伤保险条例》规定标准' },
      { label: '本人工资（申报）', value: formatMoney(input.monthlyWage) },
      { label: '统筹地区上年度职工月平均工资', value: formatMoney(input.socialAverageWage) },
      {
        label: '保底标准（社平 60%）',
        value: formatMoney(floor),
      },
      {
        label: '封顶标准（社平 300%）',
        value: formatMoney(ceiling),
      },
      { label: '计发用本人工资', value: formatMoney(capped), highlight: true, hint: capLabel },
      {
        label: '一次性伤残补助金',
        value: formatMoney(benefit),
        highlight: true,
        hint: `${formatMoney(capped)} × ${months} 个月`,
      },
      {
        label: '未计入项目',
        value: '一次性工伤医疗补助金、一次性伤残就业补助金',
        hint: '由各省规定标准',
      },
    ],
    notes,
  };
}