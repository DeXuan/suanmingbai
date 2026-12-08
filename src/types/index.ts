/**
 * 算明白 · 领域类型
 *
 * 所有计算器共享同一套输入/输出契约：
 * - 输入：表单字段（纯原始值）
 * - 输出：CalcOutcome（主结果 + 明细行 + 口径说明）
 */

export interface CalcLine {
  label: string;
  value: string;
  hint?: string;
  /** 高亮显示（合计/主结果） */
  highlight?: boolean;
}

export interface CalcOutcome {
  primaryLabel: string;
  primaryValue: string;
  lines: CalcLine[];
  notes: string[];
}

/** 一次计算的快照：输入 + 输出，用于方案对比与历史记录 */
export interface CalcSnapshot {
  id: string;
  label: string;
  createdAt: number;
  input: Record<string, unknown>;
  outcome: CalcOutcome;
}

/* ---------------- 医保门诊报销 ---------------- */

export type MedicalRegion = 'shanghai' | 'jiangxi' | 'huludao';

export interface MedicalInput {
  region: MedicalRegion;
  /** 医院等级：1 一级及以下 / 2 二级 / 3 三级 */
  level: 1 | 2 | 3;
  /** 医保目录内费用（元） */
  eligibleAmount: number;
  /** 本年度已累计达到的起付线（元） */
  accumulatedDeductible: number;
  /** 本年度已使用的报销额度（元） */
  usedCap: number;
  /** 是否退休人员 */
  retired: boolean;
}

/* ---------------- 公积金贷款 ---------------- */

export type RepaymentMethod = 'equal-payment' | 'equal-principal';

export interface HousingFundInput {
  /** 贷款金额（元） */
  loanAmount: number;
  /** 贷款年限 */
  years: number;
  /** 公积金贷款年利率（%） */
  fundRate: number;
  /** 商业贷款年利率（%） */
  commercialRate: number;
  /** 还款方式 */
  method: RepaymentMethod;
}

/* ---------------- 个税汇算 ---------------- */

export interface IncomeTaxInput {
  /** 年度综合所得收入（元） */
  annualIncome: number;
  /** 三险一金个人缴纳合计（元/年） */
  socialInsurance: number;
  /** 专项附加扣除合计（元/年） */
  specialDeductions: number;
  /** 其他扣除（个人养老金等，元/年） */
  otherDeductions: number;
  /** 已预缴税额（元，可选） */
  prepaidTax: number;
}

/* ---------------- 国补到手价 ---------------- */

export type SubsidyCategory =
  | 'fridge'
  | 'washer'
  | 'tv'
  | 'air-conditioner'
  | 'computer'
  | 'water-heater'
  | 'phone'
  | 'tablet'
  | 'wearable'
  | 'glasses';

export interface SubsidyInput {
  category: SubsidyCategory;
  /** 商品售价（元） */
  price: number;
  /** 是否一级能效（仅家电适用） */
  firstLevelEnergy: boolean;
}

/* ---------------- 养老金测算 ---------------- */

export interface PensionInput {
  /** 退休年龄：50 / 55 / 60 */
  retirementAge: 50 | 55 | 60;
  /** 累计缴费年限 */
  contributionYears: number;
  /** 本人平均缴费指数（0.6 ~ 3.0） */
  contributionIndex: number;
  /** 当地上年度职工月平均工资（元） */
  localAverageWage: number;
  /** 个人账户余额（元） */
  accountBalance: number;
}

/* ---------------- 年终奖计税 ---------------- */

export interface YearEndBonusInput {
  /** 全年一次性奖金（元） */
  bonus: number;
  /** 全年综合所得收入（不含年终奖，元） */
  annualIncome: number;
  /** 三险一金个人缴纳合计（元/年） */
  socialInsurance: number;
  /** 专项附加扣除合计（元/年） */
  specialDeductions: number;
  /** 其他扣除（元/年） */
  otherDeductions: number;
}

/* ---------------- 长护险待遇 ---------------- */

export type LtcDisabilityLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type LtcServiceType = 'institution' | 'home' | 'community';
export type LtcInsuranceType = 'employee' | 'resident';

export interface LongTermCareInput {
  /** 失能等级：0 能力完好 ~ 5 完全失能 */
  disabilityLevel: LtcDisabilityLevel;
  /** 服务类型：机构 / 居家 / 社区 */
  serviceType: LtcServiceType;
  /** 当地上年度居民人均可支配收入（元/年） */
  perCapitaIncome: number;
  /** 参保类型：职工 / 居民 */
  insuranceType: LtcInsuranceType;
}

/* ---------------- 落户积分 ---------------- */

export type EducationLevel =
  | 'college'
  | 'bachelor'
  | 'bachelorDegree'
  | 'master'
  | 'doctor';
export type TitleLevel = 'none' | 'level5' | 'level4' | 'level3' | 'intermediate' | 'senior';
export type AwardLevel = 'none' | 'municipalSpecial' | 'municipal' | 'provincial';
export type ViolationLevel = 'none' | 'administrative' | 'criminal';
/** 社保基数档位：最近 4 年内累计 36 个月（3 倍档为近 3 年累计 24 个月） */
export type SocialBaseTier = 'below-0.8' | '0.8-1' | '1-2' | '2-3' | '3-plus';

export interface SettlementPointsInput {
  /** 年龄（周岁） */
  age: number;
  /** 最高学历 */
  education: EducationLevel;
  /** 社保累计缴纳年限（年） */
  socialYears: number;
  /** 社保基数档位 */
  socialBaseTier: SocialBaseTier;
  /** 职称等级 */
  title: TitleLevel;
  /** 近 3 年累计纳税额（元） */
  taxPaid: number;
  /** 表彰奖励等级 */
  award: AwardLevel;
  /** 违法记录等级 */
  violation: ViolationLevel;
}

/* ---------------- 房贷提前还款 ---------------- */

export type PrepayStrategy = 'shorten-term' | 'reduce-payment';

export interface MortgagePrepayInput {
  /** 剩余本金（元） */
  remainingPrincipal: number;
  /** 剩余期数（月） */
  remainingMonths: number;
  /** 年利率（%） */
  annualRate: number;
  /** 提前还款金额（元） */
  prepayAmount: number;
  /** 优先方案：缩期 / 减月供 */
  strategy: PrepayStrategy;
  /** 违约金比例（提前还款金额的 %，0 表示无违约金） */
  penaltyRate: number;
}

/* ---------------- 公积金提取 ---------------- */

export type FundWithdrawScene = 'rent' | 'purchase' | 'mortgage';
export type FundWithdrawCity = 'shanghai' | 'beijing' | 'shenzhen' | 'other';

export interface HousingFundWithdrawInput {
  /** 提取场景：租房 / 购房 / 还贷 */
  scene: FundWithdrawScene;
  /** 租房场景的城市（决定月度上限） */
  city: FundWithdrawCity;
  /** 账户余额（元） */
  balance: number;
  /** 实际购房支出（元，购房场景） */
  purchaseAmount: number;
  /** 当年还款额（元，还贷场景） */
  annualRepayment: number;
  /** 月缴存额（元/月，深圳按 80% 计算时使用） */
  monthlyContribution: number;
  /** 当地租房月提取上限（元/月，其他城市使用） */
  customMonthlyCap: number;
}

/* ---------------- 房贷利率转换（LPR + 基点） ---------------- */

export interface MortgageRateInput {
  /** 剩余本金（元） */
  remainingPrincipal: number;
  /** 剩余期数（月） */
  remainingMonths: number;
  /** 原执行利率（年，%） */
  oldRate: number;
  /** 当前 5 年期以上 LPR（年，%） */
  lpr: number;
  /** 加点（基点，1 基点 = 0.01 个百分点，可为负） */
  points: number;
}

/* ---------------- 生育津贴 ---------------- */

export type DeliveryType = 'natural' | 'cesarean';

export interface MaternityAllowanceInput {
  /** 用人单位上年度职工月平均工资（元） */
  unitAverageWage: number;
  /** 产假天数（含地方奖励假） */
  leaveDays: number;
  /** 分娩方式：顺产 / 剖宫产（按难产增加天数） */
  deliveryType: DeliveryType;
  /** 胎数（多胞胎每多一胎增加天数） */
  babies: number;
  /** 本人产假前月工资（元，0 表示不填） */
  selfMonthlyWage: number;
}

/* ---------------- 失业保险金 ---------------- */

export interface UnemploymentBenefitInput {
  /** 累计缴费年限（年） */
  contributionYears: number;
  /** 当地月发放标准（元/月） */
  monthlyStandard: number;
}

/* ---------------- 工伤赔偿（一次性伤残补助金） ---------------- */

export type DisabilityLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface WorkInjuryInput {
  /** 伤残等级：1 ~ 10 级 */
  disabilityLevel: DisabilityLevel;
  /** 本人工资（受伤前 12 个月平均月缴费工资，元） */
  monthlyWage: number;
  /** 统筹地区上年度职工月平均工资（元） */
  socialAverageWage: number;
}

/* ---------------- 医保个人账户 ---------------- */

export type MedicalAccountStatus = 'active' | 'retired';

export interface MedicalAccountInput {
  /** 参保状态：在职 / 退休 */
  status: MedicalAccountStatus;
  /** 月缴费基数（元，在职） */
  contributionBase: number;
  /** 单位划入比例（%，在职；门诊共济改革后多数城市为 0） */
  unitRate: number;
  /** 退休人员每月定额划入（元） */
  retireMonthly: number;
}
