/**
 * 城市参数库（10 城：上海 / 北京 / 广州 / 深圳 / 杭州 / 成都 / 南京 / 武汉 / 西安 / 重庆）
 *
 * 定位：在既有 `policies.json`（全国通用参数 + 三地医保样例）之外，
 * 提供按城市组织的增量参数，供后续「城市选择 + 分项测算」接入。
 * 既有 `MEDICAL_POLICIES` 与本库互不影响，前者保持向后兼容。
 *
 * 数据约定：
 * - 金额单位为元 / 年（贷款额度、收入类为元），比例单位为 %（0-100），
 *   长护险支付比例为 0-1 的小数，见各字段注释；
 * - 无法核实、该市不适用或未公开的字段填 `null`，原因写进城市 `notes`
 *   与分项 `note`，不编造精确数字；
 * - `confidence` 表示该城市核心测算参数（医保、公积金、社平工资）的整体
 *   可信度，分项可信度写在 `notes` 首条：
 *   - `high`：有明确政策文号或官方公布口径支撑；
 *   - `medium`：有官方来源，但部分为参考区间、省级通用或需按年度更新；
 *   - `estimate`：关键字段为参考值 / 推算值，仅作测算示例。
 */
import beijingRaw from './beijing.json';
import chengduRaw from './chengdu.json';
import chongqingRaw from './chongqing.json';
import guangzhouRaw from './guangzhou.json';
import hangzhouRaw from './hangzhou.json';
import nanjingRaw from './nanjing.json';
import shanghaiRaw from './shanghai.json';
import shenzhenRaw from './shenzhen.json';
import wuhanRaw from './wuhan.json';
import xianRaw from './xian.json';

export type Confidence = 'high' | 'medium' | 'estimate';

/** 医院等级报销比例（%）：一级及以下 / 二级 / 三级 */
export interface LevelRates {
  level1: number | null;
  level2: number | null;
  level3: number | null;
}

/** 医保门诊参数（金额：元 / 年；比例：%） */
export interface MedicalParams {
  /** 起付线 / 自负段（在职）；null = 未核实 */
  deductible: number | null;
  /**
   * 报销比例：level1 一级及以下（北京取社区、杭州取「其他」）、
   * level2 二级、level3 三级
   */
  rates: LevelRates;
  /** 年度最高支付限额（元）；null = 未核实或该市不单列 */
  cap: number | null;
  /** 退休人员比例加成（百分点）；该市差异体现在起付线时置 0 */
  retiredBonus: number | null;
  /** 口径说明 */
  note: string;
}

/** 公积金贷款参数（金额：元；利率：%） */
export interface HousingFundParams {
  /** 家庭最高贷款额度；null = 未核实 */
  maxLoan: number | null;
  /** 单人最高贷款额度；null = 该市不单列或未核实 */
  maxLoanSingle: number | null;
  /** 含补充公积金的家庭最高额度；null = 无补充公积金制度或未核实 */
  maxLoanWithSupplement: number | null;
  /** 5 年以上首套贷款利率（年，%） */
  rate: number | null;
  /** 租房提取月限额；null = 按缴存额比例等其他口径或未核实 */
  rentWithdrawMonthlyCap: number | null;
}

/** 住房租金专项附加扣除（元 / 年，按城市档位） */
export interface HousingRentDeduction {
  tier1: number | null;
  tier2: number | null;
  tier3: number | null;
}

/** 个税专项附加扣除（元 / 年） */
export interface SpecialDeductions {
  childEducation: number | null;
  infantCare: number | null;
  elderCareOnly: number | null;
  elderCareShared: number | null;
  housingLoan: number | null;
  housingRent: HousingRentDeduction | null;
  continuingEducation: number | null;
  certificate: number | null;
}

/** 个税参数（元 / 年）。专项附加扣除为全国统一口径，各城市取值一致 */
export interface IncomeTaxParams {
  basicDeduction: number | null;
  specialDeductions: SpecialDeductions;
}

/** 年龄积分：满 `full` 分，超过 `maxAge` 岁后每岁递减 `decrementPerYear` 分 */
export interface AgeScoreParams {
  full: number;
  maxAge: number;
  decrementPerYear: number;
}

/** 学历积分（分） */
export interface EducationScoreParams {
  college: number | null;
  bachelor: number | null;
  master: number | null;
  phd: number | null;
}

/** 职称积分（分） */
export interface TitleScoreParams {
  intermediate: number | null;
  senior: number | null;
}

/** 积分落户参数（各地口径差异大，不适用时整体为 null） */
export interface SettlementParams {
  passScore: number | null;
  age: AgeScoreParams | null;
  education: EducationScoreParams | null;
  socialInsurancePerYear: number | null;
  title: TitleScoreParams | null;
}

/** 长护险参数（收入：元 / 年；支付比例：0-1） */
export interface LongTermCareParams {
  /** 居民人均可支配收入，统计口径参考值；null = 未收录 */
  residentDisposableIncome: number | null;
  /** 基金支付比例：职工 / 居民；null = 未核实（按评估等级与服务形式差别支付） */
  reimbursementRate: { employee: number; resident: number } | null;
  /** 口径说明 */
  note: string;
}

export interface CityParams {
  /** 城市 id，与文件名、CITIES 的 key 一致 */
  city: string;
  /** 中文名称 */
  name: string;
  /** 参数库版本，格式 YYYY-MM */
  version: string;
  /** 最后更新日期，格式 YYYY-MM-DD */
  updatedAt: string;
  /** 整体可信度，语义见文件头 */
  confidence: Confidence;
  /** 政策文号或官方来源名称 */
  sources: string[];
  /** 不确定项与口径说明 */
  notes: string[];
  params: {
    medical: MedicalParams;
    housingFund: HousingFundParams;
    incomeTax: IncomeTaxParams;
    /** 上年度职工月平均工资（元 / 月）；null = 未核实 */
    socialAverageWage: number | null;
    /** 该市积分落户口径；与上海 120 分制不可比时为 null */
    settlement: SettlementParams | null;
    longTermCare: LongTermCareParams | null;
  };
}

/** 参数库版本，与各城市 JSON 的 `version` 保持一致 */
export const CITY_DATA_VERSION = '2026-12';

const CITY_LIST: CityParams[] = [
  shanghaiRaw as unknown as CityParams,
  beijingRaw as unknown as CityParams,
  guangzhouRaw as unknown as CityParams,
  shenzhenRaw as unknown as CityParams,
  hangzhouRaw as unknown as CityParams,
  chengduRaw as unknown as CityParams,
  nanjingRaw as unknown as CityParams,
  wuhanRaw as unknown as CityParams,
  xianRaw as unknown as CityParams,
  chongqingRaw as unknown as CityParams,
];

/** 全部城市参数，按城市 id 索引 */
export const CITIES: Record<string, CityParams> = Object.fromEntries(
  CITY_LIST.map((city): [string, CityParams] => [city.city, city]),
);

/** 按城市 id 取参数；未收录返回 undefined */
export function getCity(id: string): CityParams | undefined {
  return CITIES[id];
}

/** 城市列表（保持录入顺序：上海 / 北京 / 广州 / 深圳 / 杭州 / 成都 / 南京 / 武汉 / 西安 / 重庆） */
export function listCities(): Array<{ id: string; name: string; confidence: Confidence }> {
  return CITY_LIST.map(({ city, name, confidence }) => ({ id: city, name, confidence }));
}
