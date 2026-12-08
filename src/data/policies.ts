/**
 * 政策参数库加载器
 *
 * 参数值统一维护在 policies.json（含 version / updatedAt / sources 元信息），
 * 本文件仅负责类型化导出，保持既有 import 路径不变。
 * 口径提示：各地政策存在差异，本库为样例参数，实际以参保地官方发布为准。
 */
import type {
  AwardLevel,
  DisabilityLevel,
  EducationLevel,
  FundWithdrawCity,
  LtcInsuranceType,
  MedicalRegion,
  SocialBaseTier,
  TitleLevel,
  ViolationLevel,
} from '../types';
import raw from './policies.json';

export interface MedicalPolicy {
  region: string;
  /** 起付线/自负段（元/年） */
  deductible: number;
  /** 报销比例：一级 / 二级 / 三级（%） */
  rates: [number, number, number];
  /** 退休人员加百分点 */
  retiredBonus: number;
  /** 年度限额（元）：退休 / 在职 */
  cap: { active: number; retired: number };
  /** 口径说明 */
  note: string;
  /** 来源文章 */
  source: string;
}

export interface SubsidyRule {
  label: string;
  /** 补贴比例 */
  rate: number;
  /** 单件上限（元） */
  maxAmount: number;
  /** 单价上限（元），0 表示不限 */
  priceLimit: number;
  /** 是否要求一级能效 */
  requireFirstLevel: boolean;
}

interface PolicyFile {
  version: string;
  updatedAt: string;
  sources: Record<string, string[]>;
  medical: Record<MedicalRegion, MedicalPolicy>;
  incomeTaxBrackets: Array<{ limit: number | null; rate: number; deduct: number }>;
  basicDeduction: number;
  subsidyRules: Record<string, SubsidyRule>;
  housingFundRate: number;
  commercialRate: number;
  pensionMonths: Record<string, number>;
  bonusMonthlyBrackets: Array<{ limit: number | null; rate: number; deduct: number }>;
  longTermCare: LongTermCarePolicy;
  settlement: SettlementPolicy;
  mortgagePrepay: { note: string; source: string };
  housingFundWithdraw: HousingFundWithdrawPolicy;
  mortgageRate: MortgageRatePolicy;
  maternityAllowance: MaternityAllowancePolicy;
  unemploymentBenefit: UnemploymentBenefitPolicy;
  workInjury: WorkInjuryPolicy;
  medicalAccount: MedicalAccountPolicy;
}

export interface LongTermCarePolicy {
  /** 起步阶段最低保障失能等级 */
  minimumLevel: number;
  /** 年度支付上限占人均可支配收入比例 */
  capRatio: number;
  /** 报销比例：职工 / 居民 */
  reimburseRatio: Record<LtcInsuranceType, number>;
  note: string;
  source: string;
}

export interface SettlementPolicy {
  /** 标准分 */
  standardScore: number;
  /**
   * 年龄指标：≤fullScoreAge 岁满 30 分；fullScoreAge+1 至 baseAgeFrom 岁按
   * baseScore + (baseAgeFrom − 年龄) × incrementPerYearYounger 计；
   * baseAgeFrom–baseAgeTo 岁固定 baseScore；超过 baseAgeTo 岁为 0 分。
   */
  age: {
    fullScore: number;
    fullScoreAge: number;
    baseScore: number;
    baseAgeFrom: number;
    baseAgeTo: number;
    incrementPerYearYounger: number;
  };
  /** 学历积分 */
  education: Record<EducationLevel, number>;
  /** 社保每满 1 年积分 */
  socialPerYear: number;
  /** 社保基数档位积分 */
  socialBaseTiers: Record<SocialBaseTier, number>;
  /** 职称积分 */
  title: Record<TitleLevel, number>;
  /** 纳税加分：每 perAmount 元积 points 分，上限 maxPoints */
  tax: { perAmount: number; points: number; maxPoints: number };
  /** 表彰奖励积分 */
  award: Record<AwardLevel, number>;
  /** 违法记录减分 */
  violation: Record<ViolationLevel, number>;
  note: string;
  source: string;
}

export interface HousingFundWithdrawPolicy {
  /** 租房月度提取上限（元）：城市 → 上限；null 表示按缴存额比例或需自行填写 */
  rentMonthlyCap: Record<FundWithdrawCity, number | null>;
  /** 深圳按无房职工月缴存额的比例提取 */
  shenzhenRatio: number;
  /** 各城市口径说明 */
  cityNotes: Record<FundWithdrawCity, string>;
  note: string;
  source: string;
}

export interface MortgageRatePolicy {
  /** 5 年期以上 LPR 参考值（年，%） */
  lpr5y: number;
  /** LPR 取值说明 */
  lprNote: string;
  /** 1 基点对应百分点 */
  pointUnit: number;
  note: string;
  source: string;
  sources: string[];
}

export interface MaternityAllowancePolicy {
  /** 国家规定基础产假天数 */
  baseLeaveDays: number;
  /** 默认产假天数（国家 98 天 + 常见地方奖励假 60 天） */
  defaultLeaveDays: number;
  /** 剖宫产等难产增加天数 */
  cesareanExtraDays: number;
  /** 多胞胎每多一胎增加天数 */
  multiplesExtraDaysPerBaby: number;
  /** 单位上年度职工月平均工资默认值（元） */
  defaultUnitAverageWage: number;
  note: string;
  source: string;
  sources: string[];
}

export interface UnemploymentBenefitPolicy {
  /** 最低累计缴费年限（年） */
  minContributionYears: number;
  /** 分档：满 minYears 不足 maxYears 最长可领 months 个月 */
  tiers: Array<{ minYears: number; maxYears: number | null; months: number }>;
  /** 当地月标准参考值（元/月） */
  defaultMonthlyStandard: number;
  note: string;
  source: string;
  sources: string[];
}

export interface WorkInjuryPolicy {
  /** 伤残等级 → 一次性伤残补助金月数 */
  monthRatios: Record<DisabilityLevel, number>;
  /** 本人工资保底比例（社平工资的 60%） */
  wageFloorRatio: number;
  /** 本人工资封顶比例（社平工资的 300%） */
  wageCeilingRatio: number;
  note: string;
  source: string;
  sources: string[];
}

export interface MedicalAccountPolicy {
  /** 在职个人缴费划入比例（%） */
  personalRate: number;
  /** 单位缴费划入比例默认值（%，门诊共济改革后多为 0） */
  defaultUnitRate: number;
  /** 退休人员月定额划入参考值（元） */
  defaultRetireMonthly: number;
  note: string;
  source: string;
  sources: string[];
}

const data = raw as unknown as PolicyFile;

/** 参数库版本，如 "2026-12" */
export const POLICY_VERSION = data.version;
/** 参数库最后更新日期 */
export const POLICY_UPDATED_AT = data.updatedAt;
/** 各计算器参数来源文章 */
export const POLICY_SOURCES = data.sources;

export const MEDICAL_POLICIES: Record<MedicalRegion, MedicalPolicy> = data.medical;

/** 个税：综合所得年度税率表（居民个人），limit 为 null 表示无上限 */
export const INCOME_TAX_BRACKETS: Array<{ limit: number; rate: number; deduct: number }> =
  data.incomeTaxBrackets.map((bracket) => ({
    ...bracket,
    limit: bracket.limit ?? Infinity,
  }));

/** 个税基本减除费用（元/年） */
export const BASIC_DEDUCTION = data.basicDeduction;

/** 国补：家电 6 类 + 数码 4 类 */
export const SUBSIDY_RULES: Record<string, SubsidyRule> = data.subsidyRules;

/** 公积金贷款基准利率（年，%） */
export const HOUSING_FUND_RATE = data.housingFundRate;
/** 商业贷款参考利率（年，%） */
export const COMMERCIAL_RATE = data.commercialRate;

/** 养老金：个人账户计发月数（按退休年龄） */
export const PENSION_MONTHS: Record<number, number> = Object.fromEntries(
  Object.entries(data.pensionMonths).map(([age, months]) => [Number(age), months]),
);

/** 年终奖：按月换算后的月度税率表（limit 为 null 表示无上限） */
export const BONUS_MONTHLY_BRACKETS: Array<{ limit: number; rate: number; deduct: number }> =
  data.bonusMonthlyBrackets.map((bracket) => ({
    ...bracket,
    limit: bracket.limit ?? Infinity,
  }));

/** 长护险待遇参数 */
export const LONG_TERM_CARE_POLICY: LongTermCarePolicy = data.longTermCare;

/** 落户积分参数（上海居住证积分参考基准） */
export const SETTLEMENT_POLICY: SettlementPolicy = data.settlement;

/** 房贷提前还款口径说明 */
export const MORTGAGE_PREPAY_NOTE = data.mortgagePrepay.note;

/** 公积金提取参数 */
export const HOUSING_FUND_WITHDRAW_POLICY: HousingFundWithdrawPolicy =
  data.housingFundWithdraw;

/** 房贷利率转换参数（LPR + 基点） */
export const MORTGAGE_RATE_POLICY: MortgageRatePolicy = data.mortgageRate;

/** 生育津贴参数 */
export const MATERNITY_ALLOWANCE_POLICY: MaternityAllowancePolicy = data.maternityAllowance;

/** 失业保险金参数 */
export const UNEMPLOYMENT_BENEFIT_POLICY: UnemploymentBenefitPolicy = data.unemploymentBenefit;

/** 工伤保险一次性伤残补助金参数 */
export const WORK_INJURY_POLICY: WorkInjuryPolicy = data.workInjury;

/** 医保个人账户划入参数 */
export const MEDICAL_ACCOUNT_POLICY: MedicalAccountPolicy = data.medicalAccount;
