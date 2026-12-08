/**
 * 医保个人账户计算器
 *
 * 在职：每月划入 = 缴费基数 × (个人缴费 2% + 单位划入比例)
 *       2021 年门诊共济改革后，多数城市单位缴费不再划入个人账户（单位比例默认 0）。
 * 退休：每月划入 = 当地定额。
 * 年度累计 = 每月划入 × 12；账户可用于配偶、父母、子女的家庭共济。
 */
import type { CalcOutcome, MedicalAccountInput } from '../../types';
import { MEDICAL_ACCOUNT_POLICY } from '../../data/policies';
import { formatMoney, formatNumber, formatPercent } from '../format';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calcMedicalAccount(input: MedicalAccountInput): CalcOutcome {
  const policy = MEDICAL_ACCOUNT_POLICY;
  const notes: string[] = [
    policy.note,
    '个人账户资金可结转使用和继承，具体划入口径（基数上下限、退休定额）以参保地医保部门公布为准。',
    '数据来源：' + policy.source,
  ];

  const retired = input.status === 'retired';

  if (!retired && input.contributionBase <= 0) {
    return {
      primaryLabel: '每月划入个人账户',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['在职人员请输入大于 0 的月缴费基数。', ...notes],
    };
  }

  if (retired && input.retireMonthly < 0) {
    return {
      primaryLabel: '每月划入个人账户',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['退休人员每月定额划入不能为负。', ...notes],
    };
  }

  if (retired) {
    const monthly = round2(input.retireMonthly);
    const annual = round2(monthly * 12);
    return {
      primaryLabel: '每月划入个人账户',
      primaryValue: formatMoney(monthly),
      lines: [
        { label: '参保状态', value: '退休' },
        {
          label: '划入方式',
          value: '当地定额划入',
          hint: '各地 50~150 元/月不等，以当地规定为准',
        },
        { label: '每月划入合计', value: formatMoney(monthly), highlight: true, hint: '当地定额' },
        { label: '年度累计划入', value: formatMoney(annual), highlight: true },
        {
          label: '家庭共济',
          value: '可用于配偶、父母、子女',
          hint: '支付其在定点医药机构的个人负担费用',
        },
      ],
      notes,
    };
  }

  const personal = round2(input.contributionBase * (policy.personalRate / 100));
  const unitRate = Math.max(0, input.unitRate);
  const unit = round2(input.contributionBase * (unitRate / 100));
  const monthly = round2(personal + unit);
  const annual = round2(monthly * 12);

  return {
    primaryLabel: '每月划入个人账户',
    primaryValue: formatMoney(monthly),
    lines: [
      { label: '参保状态', value: '在职' },
      { label: '月缴费基数', value: formatMoney(input.contributionBase) },
      {
        label: '个人缴费比例',
        value: formatPercent(policy.personalRate, 0),
        hint: '个人缴费全部划入个人账户',
      },
      { label: '个人缴费划入', value: formatMoney(personal) },
      {
        label: '单位划入比例',
        value: formatPercent(unitRate, 2),
        hint: '2021 年门诊共济改革后多数城市为 0',
      },
      { label: '单位缴费划入', value: formatMoney(unit) },
      { label: '每月划入合计', value: formatMoney(monthly), highlight: true },
      { label: '年度累计划入', value: formatMoney(annual), highlight: true },
      {
        label: '占缴费基数比例',
        value: formatPercent(round2((monthly / input.contributionBase) * 100), 2),
      },
      {
        label: '家庭共济',
        value: '可用于配偶、父母、子女',
        hint: '支付其在定点医药机构的个人负担费用',
      },
    ],
    notes: [
      ...notes,
      `本测算按个人 ${formatNumber(policy.personalRate, 0)}% + 单位 ${formatNumber(unitRate, 2)}% 计算，未考虑缴费基数上下限与地方补充划入规则。`,
    ],
  };
}