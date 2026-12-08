/**
 * 长护险待遇计算器
 *
 * 起步阶段仅保障重度失能（3 级及以上）。
 * 年度支付上限 = 当地上年度居民人均可支配收入 × 50%
 * 月报销额 = 年度支付上限 ÷ 12 × 报销比例（职工约 70%、居民约 50%）
 */
import type {
  CalcOutcome,
  LongTermCareInput,
  LtcDisabilityLevel,
  LtcInsuranceType,
  LtcServiceType,
} from '../../types';
import { LONG_TERM_CARE_POLICY } from '../../data/policies';
import { formatMoney, formatPercent } from '../format';

const LEVEL_LABELS: Record<LtcDisabilityLevel, string> = {
  0: '0 级（能力完好）',
  1: '1 级（轻度失能）',
  2: '2 级（中度失能）',
  3: '3 级（重度失能）',
  4: '4 级（极重度失能）',
  5: '5 级（完全失能）',
};

const SERVICE_LABELS: Record<LtcServiceType, string> = {
  institution: '机构护理',
  home: '居家护理',
  community: '社区护理',
};

const INSURANCE_LABELS: Record<LtcInsuranceType, string> = {
  employee: '职工医保',
  resident: '居民医保',
};

export function calcLongTermCare(input: LongTermCareInput): CalcOutcome {
  const policy = LONG_TERM_CARE_POLICY;
  const notes: string[] = [policy.note, '数据来源：' + policy.source];
  const levelLabel = LEVEL_LABELS[input.disabilityLevel];
  const serviceLabel = SERVICE_LABELS[input.serviceType];
  const insuranceLabel = INSURANCE_LABELS[input.insuranceType];

  if (input.perCapitaIncome <= 0) {
    return {
      primaryLabel: '月报销额（长护险）',
      primaryValue: '¥0.00',
      lines: [],
      notes: ['请输入大于 0 的当地居民人均可支配收入。', ...notes],
    };
  }

  const eligible = input.disabilityLevel >= policy.minimumLevel;
  const baseLines = [
    { label: '失能等级', value: levelLabel },
    { label: '服务类型', value: serviceLabel, hint: '各地按服务类型另设支付标准' },
    { label: '参保类型', value: insuranceLabel },
    { label: '当地居民人均可支配收入', value: formatMoney(input.perCapitaIncome) },
    { label: '年度支付上限', value: formatMoney(input.perCapitaIncome * policy.capRatio), hint: '人均可支配收入 × 50%' },
  ];

  if (!eligible) {
    return {
      primaryLabel: '月报销额（长护险）',
      primaryValue: '¥0.00',
      lines: [...baseLines, { label: '保障资格', value: '不符合', highlight: true }],
      notes: ['起步阶段仅保障重度失能（3 级及以上），当前失能等级不在保障范围。', ...notes],
    };
  }

  const ratio = policy.reimburseRatio[input.insuranceType];
  const cap = input.perCapitaIncome * policy.capRatio;
  const monthly = (cap / 12) * ratio;
  const annual = cap * ratio;

  return {
    primaryLabel: '月报销额（长护险）',
    primaryValue: formatMoney(monthly),
    lines: [
      ...baseLines,
      { label: '报销比例', value: formatPercent(ratio * 100, 0) },
      { label: '月报销额', value: formatMoney(monthly), highlight: true, hint: '年度上限 ÷ 12 × 报销比例' },
      { label: '年度报销额', value: formatMoney(annual), highlight: true },
      { label: '保障资格', value: '符合（重度失能）' },
    ],
    notes,
  };
}