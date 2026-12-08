/**
 * 落户积分计算器（上海居住证积分为参考基准）
 *
 * 依据《上海市居住证积分管理办法》及知识库文章 mp-20261011-sh-points-120：
 * - 年龄：56–60 周岁积 5 分，每减少 1 岁加 2 分，最高 30 分；
 * - 学历与职称（技能等级）二选一取高，不叠加；
 * - 社保：每满 1 年 3 分；社保基数按最近 4 年累计 36 个月分档；
 * - 加分：纳税、表彰；减分：违法记录。
 */
import type {
  AwardLevel,
  CalcOutcome,
  EducationLevel,
  SettlementPointsInput,
  SocialBaseTier,
  TitleLevel,
  ViolationLevel,
} from '../../types';
import { SETTLEMENT_POLICY } from '../../data/policies';
import { formatMoney } from '../format';

const EDUCATION_LABELS: Record<EducationLevel, string> = {
  college: '大专',
  bachelor: '本科（无学位）',
  bachelorDegree: '本科 + 学士学位',
  master: '硕士',
  doctor: '博士',
};

const TITLE_LABELS: Record<TitleLevel, string> = {
  none: '无职称/技能等级',
  level5: '五级（初级技能）',
  level4: '四级（中级技能）',
  level3: '三级（高级技能）',
  intermediate: '二级或中级职称',
  senior: '一级或高级职称',
};

const AWARD_LABELS: Record<AwardLevel, string> = {
  none: '无表彰',
  municipalSpecial: '市级专项性表彰',
  municipal: '市级综合性表彰',
  provincial: '省部级及以上表彰',
};

const VIOLATION_LABELS: Record<ViolationLevel, string> = {
  none: '无违法记录',
  administrative: '5 年内行政拘留等（每条扣 50 分）',
  criminal: '一般刑事犯罪记录（每条扣 150 分）',
};

const SOCIAL_BASE_LABELS: Record<SocialBaseTier, string> = {
  'below-0.8': '低于 0.8 倍',
  '0.8-1': '0.8 倍至 1 倍',
  '1-2': '1 倍至 2 倍',
  '2-3': '2 倍至 3 倍',
  '3-plus': '3 倍及以上（近 3 年累计 24 个月）',
};

/** 按官方口径计算年龄分：56-60 岁 5 分，每年轻 1 岁 +2 分，最高 30 分 */
function calcAgePoints(age: number): number {
  const p = SETTLEMENT_POLICY.age;
  if (age <= p.fullScoreAge) return p.fullScore;
  if (age <= p.baseAgeFrom) {
    const points = p.baseScore + (p.baseAgeFrom - age) * p.incrementPerYearYounger;
    return Math.min(p.fullScore, points);
  }
  if (age <= p.baseAgeTo) return p.baseScore;
  return 0;
}

export function calcSettlementPoints(input: SettlementPointsInput): CalcOutcome {
  const policy = SETTLEMENT_POLICY;
  const notes: string[] = [
    policy.note,
    '模拟结果仅供参考，实际积分以当地人才服务中心审核认定为准。数据来源：' + policy.source,
  ];

  if (!Number.isFinite(input.age) || input.age <= 0) {
    return {
      primaryLabel: '模拟积分总分',
      primaryValue: '0 分',
      lines: [],
      notes: ['请输入大于 0 的年龄。', ...notes],
    };
  }

  const agePoints = calcAgePoints(input.age);
  const educationPoints = policy.education[input.education] ?? 0;
  const titlePoints = policy.title[input.title] ?? 0;
  // 学历与职称（技能等级）二选一取高，不叠加
  const educationTitlePoints = Math.max(educationPoints, titlePoints);
  const socialYears = Math.max(0, Math.floor(input.socialYears));
  const socialPoints = socialYears * policy.socialPerYear;
  const socialBasePoints = policy.socialBaseTiers[input.socialBaseTier] ?? 0;
  const taxBase = Math.max(0, input.taxPaid);
  const taxPoints = Math.min(
    policy.tax.maxPoints,
    Math.floor(taxBase / policy.tax.perAmount) * policy.tax.points,
  );
  const awardPoints = policy.award[input.award] ?? 0;
  const violationPoints = policy.violation[input.violation] ?? 0;

  const total =
    agePoints +
    educationTitlePoints +
    socialPoints +
    socialBasePoints +
    taxPoints +
    awardPoints -
    violationPoints;
  const gap = policy.standardScore - total;

  const ageHint =
    input.age <= policy.age.fullScoreAge
      ? `${input.age} 岁，${policy.age.fullScoreAge} 岁及以下满分`
      : input.age <= policy.age.baseAgeTo
        ? `${input.age} 岁：${policy.age.baseScore} + (${policy.age.baseAgeFrom} − ${input.age}) × ${policy.age.incrementPerYearYounger}`
        : `${input.age} 岁，超过 ${policy.age.baseAgeTo} 岁不计分`;

  return {
    primaryLabel: '模拟积分总分',
    primaryValue: `${total} 分`,
    lines: [
      {
        label: '年龄',
        value: `${agePoints} 分`,
        hint: ageHint,
      },
      { label: '学历', value: `${educationPoints} 分`, hint: EDUCATION_LABELS[input.education] },
      { label: '职称/技能等级', value: `${titlePoints} 分`, hint: TITLE_LABELS[input.title] },
      {
        label: '学历与职称（取高）',
        value: `${educationTitlePoints} 分`,
        hint: '两项二选一，不叠加',
        highlight: true,
      },
      {
        label: '社保年限',
        value: `${socialPoints} 分`,
        hint: `${socialYears} 年 × ${policy.socialPerYear} 分/年`,
      },
      {
        label: '社保基数',
        value: `${socialBasePoints} 分`,
        hint: SOCIAL_BASE_LABELS[input.socialBaseTier],
      },
      {
        label: '纳税',
        value: `${taxPoints} 分`,
        hint: `近 3 年累计纳税 ${formatMoney(taxBase)}，每 10 万元 10 分，最高 ${policy.tax.maxPoints} 分`,
      },
      { label: '表彰奖励', value: `${awardPoints} 分`, hint: AWARD_LABELS[input.award] },
      {
        label: '违法记录减分',
        value: `-${violationPoints} 分`,
        hint: VIOLATION_LABELS[input.violation],
      },
      { label: '积分总分', value: `${total} 分`, highlight: true },
      {
        label: '距标准分',
        value: gap > 0 ? `${gap} 分` : '已达标',
        highlight: true,
        hint: `标准分 ${policy.standardScore} 分`,
      },
      { label: '资格状态', value: gap > 0 ? '暂未达标' : '预计达标' },
    ],
    notes,
  };
}
