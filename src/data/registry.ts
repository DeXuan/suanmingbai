/**
 * 政策参数注册表（借鉴 OpenFisca 的参数登记思路）
 *
 * 把 policies.json 与 cities/index.ts 中的参数展开为「计算器 → 参数 → 值 → 来源」
 * 的扁平条目，供「参数与来源」页统一检索。所有条目均由现有数据源生成，
 * 不在此处另存数值，避免口径漂移。
 */
import {
  BASIC_DEDUCTION,
  BONUS_MONTHLY_BRACKETS,
  COMMERCIAL_RATE,
  HOUSING_FUND_RATE,
  HOUSING_FUND_WITHDRAW_POLICY,
  INCOME_TAX_BRACKETS,
  LONG_TERM_CARE_POLICY,
  MATERNITY_ALLOWANCE_POLICY,
  MEDICAL_ACCOUNT_POLICY,
  MEDICAL_POLICIES,
  MORTGAGE_PREPAY_NOTE,
  MORTGAGE_RATE_POLICY,
  PENSION_MONTHS,
  POLICY_SOURCES,
  POLICY_UPDATED_AT,
  POLICY_VERSION,
  SETTLEMENT_POLICY,
  SUBSIDY_RULES,
  UNEMPLOYMENT_BENEFIT_POLICY,
  WORK_INJURY_POLICY,
} from './policies';
import { CITIES, type Confidence } from './cities';
import type { FundWithdrawCity } from '../types';

/** 单个参数条目：calculator 为计算器 id（城市条目为城市 id） */
export interface ParamEntry {
  calculator: string;
  label: string;
  value: string;
  source: string;
  note?: string;
}

/** 计算器 id → 中文名称（顺序即「参数与来源」页的分组顺序） */
export const CALCULATOR_LABELS: Record<string, string> = {
  medical: '医保门诊报销',
  'medical-account': '医保个人账户',
  'long-term-care': '长护险待遇',
  pension: '养老金测算',
  'maternity-allowance': '生育津贴',
  'unemployment-benefit': '失业保险金',
  'work-injury': '工伤赔偿',
  'housing-fund': '公积金贷款',
  'mortgage-prepay': '房贷提前还款',
  'mortgage-rate': '房贷利率转换',
  'housing-fund-withdraw': '公积金提取',
  'income-tax': '个税汇算',
  'year-end-bonus': '年终奖计税',
  'settlement-points': '落户积分',
  subsidy: '国补到手价',
};

/** 参数注册表版本，跟随 policies.json 的 version */
export const POLICY_REGISTRY_VERSION = POLICY_VERSION;

/** 参数库最后更新日期 */
export const POLICY_REGISTRY_UPDATED_AT = POLICY_UPDATED_AT;

/** 全部 15 个计算器 id（用于测试与页面校验） */
export const POLICY_CALCULATORS = Object.keys(CALCULATOR_LABELS);

const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: '高可信',
  medium: '中可信',
  estimate: '估算值',
};

function money(value: number): string {
  return `¥${value.toLocaleString('zh-CN')}`;
}

function percent(value: number): string {
  return `${value}%`;
}

function joinSource(key: string): string {
  return (POLICY_SOURCES[key] ?? []).join('；');
}

function entry(
  calculator: string,
  label: string,
  value: string,
  source: string,
  note?: string,
): ParamEntry {
  return { calculator, label, value, source, note };
}

/** 全国政策参数条目（覆盖全部 15 个计算器） */
function buildPolicyEntries(): ParamEntry[] {
  const entries: ParamEntry[] = [];

  // 医保门诊报销：三地口径
  for (const policy of Object.values(MEDICAL_POLICIES)) {
    const source = policy.source || joinSource('medical');
    entries.push(
      entry('medical', `${policy.region} · 门诊起付线`, `${money(policy.deductible)}/年`, source, policy.note),
      entry(
        'medical',
        `${policy.region} · 报销比例（一级/二级/三级）`,
        `${percent(policy.rates[0])} / ${percent(policy.rates[1])} / ${percent(policy.rates[2])}`,
        source,
      ),
      entry('medical', `${policy.region} · 退休人员加成`, `${policy.retiredBonus} 个百分点`, source),
      entry(
        'medical',
        `${policy.region} · 年度限额（在职/退休）`,
        `${money(policy.cap.active)} / ${money(policy.cap.retired)}`,
        source,
      ),
    );
  }

  // 个税汇算：七级税率表 + 基本减除费用
  INCOME_TAX_BRACKETS.forEach((bracket, index) => {
    const limitText =
      bracket.limit === Infinity ? '超过 960,000 元' : `不超过 ${money(bracket.limit)}`;
    entries.push(
      entry(
        'income-tax',
        `综合所得税率表 · 第 ${index + 1} 级`,
        `${limitText}：${percent(bracket.rate * 100)}，速算扣除数 ${money(bracket.deduct)}`,
        joinSource('incomeTax'),
      ),
    );
  });
  entries.push(
    entry('income-tax', '基本减除费用', `${money(BASIC_DEDUCTION)}/年`, joinSource('incomeTax')),
  );

  // 国补到手价：10 类商品补贴规则
  for (const rule of Object.values(SUBSIDY_RULES)) {
    const constraints = [`单件上限 ${money(rule.maxAmount)}`];
    if (rule.priceLimit > 0) constraints.push(`单价不超过 ${money(rule.priceLimit)}`);
    if (rule.requireFirstLevel) constraints.push('要求一级能效/水效');
    entries.push(
      entry(
        'subsidy',
        `${rule.label}补贴`,
        `${percent(rule.rate * 100)}，${constraints.join('，')}`,
        joinSource('subsidy'),
      ),
    );
  }

  // 公积金贷款：基准利率与商业贷款参考利率
  entries.push(
    entry(
      'housing-fund',
      '公积金贷款基准利率',
      `${percent(HOUSING_FUND_RATE)}（年）`,
      joinSource('housingFund'),
    ),
    entry(
      'housing-fund',
      '商业贷款参考利率',
      `${percent(COMMERCIAL_RATE)}（年）`,
      joinSource('housingFund'),
    ),
  );

  // 养老金：个人账户计发月数
  for (const [age, months] of Object.entries(PENSION_MONTHS)) {
    entries.push(
      entry('pension', `${age} 岁退休计发月数`, `${months} 个月`, joinSource('pension')),
    );
  }

  // 年终奖：按月换算税率表
  BONUS_MONTHLY_BRACKETS.forEach((bracket, index) => {
    const limitText =
      bracket.limit === Infinity ? '超过 80,000 元' : `不超过 ${money(bracket.limit)}`;
    entries.push(
      entry(
        'year-end-bonus',
        `年终奖月度税率表 · 第 ${index + 1} 级`,
        `${limitText}：${percent(bracket.rate * 100)}，速算扣除数 ${money(bracket.deduct)}`,
        joinSource('yearEndBonus'),
      ),
    );
  });

  // 长护险待遇
  const ltcSource = LONG_TERM_CARE_POLICY.source;
  entries.push(
    entry(
      'long-term-care',
      '最低保障失能等级',
      `${LONG_TERM_CARE_POLICY.minimumLevel} 级及以上`,
      ltcSource,
      LONG_TERM_CARE_POLICY.note,
    ),
    entry(
      'long-term-care',
      '年度支付上限比例',
      percent(LONG_TERM_CARE_POLICY.capRatio * 100),
      ltcSource,
    ),
    entry(
      'long-term-care',
      '报销比例（职工/居民）',
      `${percent(LONG_TERM_CARE_POLICY.reimburseRatio.employee * 100)} / ${percent(LONG_TERM_CARE_POLICY.reimburseRatio.resident * 100)}`,
      ltcSource,
    ),
  );

  // 落户积分
  const settlementSource = SETTLEMENT_POLICY.source;
  entries.push(
    entry('settlement-points', '落户标准分', `${SETTLEMENT_POLICY.standardScore} 分`, settlementSource),
    entry(
      'settlement-points',
      '年龄积分规则',
      `≤${SETTLEMENT_POLICY.age.fullScoreAge} 岁满 ${SETTLEMENT_POLICY.age.fullScore} 分；${SETTLEMENT_POLICY.age.baseAgeFrom}–${SETTLEMENT_POLICY.age.baseAgeTo} 岁 ${SETTLEMENT_POLICY.age.baseScore} 分；每年轻 1 岁 +${SETTLEMENT_POLICY.age.incrementPerYearYounger} 分`,
      settlementSource,
      SETTLEMENT_POLICY.note,
    ),
    entry(
      'settlement-points',
      '学历积分',
      `大专 ${SETTLEMENT_POLICY.education.college} / 本科无学位 ${SETTLEMENT_POLICY.education.bachelor} / 本科+学士 ${SETTLEMENT_POLICY.education.bachelorDegree} / 硕士 ${SETTLEMENT_POLICY.education.master} / 博士 ${SETTLEMENT_POLICY.education.doctor}`,
      settlementSource,
    ),
    entry(
      'settlement-points',
      '社保积分（每满 1 年）',
      `${SETTLEMENT_POLICY.socialPerYear} 分`,
      settlementSource,
    ),
    entry(
      'settlement-points',
      '社保基数档位积分',
      `低于 0.8 倍 ${SETTLEMENT_POLICY.socialBaseTiers['below-0.8']} / 0.8–1 倍 ${SETTLEMENT_POLICY.socialBaseTiers['0.8-1']} / 1–2 倍 ${SETTLEMENT_POLICY.socialBaseTiers['1-2']} / 2–3 倍 ${SETTLEMENT_POLICY.socialBaseTiers['2-3']} / 3 倍及以上 ${SETTLEMENT_POLICY.socialBaseTiers['3-plus']}`,
      settlementSource,
    ),
    entry(
      'settlement-points',
      '职称积分',
      `五级 ${SETTLEMENT_POLICY.title.level5} / 四级 ${SETTLEMENT_POLICY.title.level4} / 三级 ${SETTLEMENT_POLICY.title.level3} / 中级 ${SETTLEMENT_POLICY.title.intermediate} / 高级 ${SETTLEMENT_POLICY.title.senior}`,
      settlementSource,
    ),
    entry(
      'settlement-points',
      '纳税加分',
      `每 ${money(SETTLEMENT_POLICY.tax.perAmount)} 加 ${SETTLEMENT_POLICY.tax.points} 分，最高 ${SETTLEMENT_POLICY.tax.maxPoints} 分`,
      settlementSource,
    ),
    entry(
      'settlement-points',
      '违法记录减分',
      `行政拘留 ${SETTLEMENT_POLICY.violation.administrative} / 刑事犯罪 ${SETTLEMENT_POLICY.violation.criminal}`,
      settlementSource,
    ),
  );

  // 房贷提前还款
  entries.push(
    entry(
      'mortgage-prepay',
      '测算口径',
      '按等额本息剩余贷款测算，可扣提前还款违约金',
      joinSource('mortgagePrepay'),
      MORTGAGE_PREPAY_NOTE,
    ),
  );

  // 公积金提取
  const withdrawSource = HOUSING_FUND_WITHDRAW_POLICY.source;
  const withdrawCityLabels: Array<[FundWithdrawCity, string, number | null]> = [
    ['shanghai', '上海', HOUSING_FUND_WITHDRAW_POLICY.rentMonthlyCap.shanghai],
    ['beijing', '北京', HOUSING_FUND_WITHDRAW_POLICY.rentMonthlyCap.beijing],
    ['shenzhen', '深圳', HOUSING_FUND_WITHDRAW_POLICY.rentMonthlyCap.shenzhen],
    ['other', '其他城市', HOUSING_FUND_WITHDRAW_POLICY.rentMonthlyCap.other],
  ];
  for (const [cityKey, cityName, cap] of withdrawCityLabels) {
    entries.push(
      entry(
        'housing-fund-withdraw',
        `${cityName} · 租房月度提取上限`,
        cap === null ? '按缴存额比例或自行填写' : `${money(cap)}/月`,
        withdrawSource,
        HOUSING_FUND_WITHDRAW_POLICY.cityNotes[cityKey],
      ),
    );
  }
  entries.push(
    entry(
      'housing-fund-withdraw',
      '深圳无房职工提取比例',
      percent(HOUSING_FUND_WITHDRAW_POLICY.shenzhenRatio * 100),
      withdrawSource,
    ),
  );

  // 房贷利率转换
  entries.push(
    entry(
      'mortgage-rate',
      '5 年期以上 LPR 参考值',
      `${percent(MORTGAGE_RATE_POLICY.lpr5y)}（年）`,
      MORTGAGE_RATE_POLICY.source,
      MORTGAGE_RATE_POLICY.lprNote,
    ),
    entry(
      'mortgage-rate',
      '1 基点对应百分点',
      `${MORTGAGE_RATE_POLICY.pointUnit} 个百分点`,
      MORTGAGE_RATE_POLICY.source,
    ),
  );

  // 生育津贴
  const maternitySource = MATERNITY_ALLOWANCE_POLICY.source;
  entries.push(
    entry(
      'maternity-allowance',
      '国家规定基础产假',
      `${MATERNITY_ALLOWANCE_POLICY.baseLeaveDays} 天`,
      maternitySource,
    ),
    entry(
      'maternity-allowance',
      '默认产假天数',
      `${MATERNITY_ALLOWANCE_POLICY.defaultLeaveDays} 天`,
      maternitySource,
    ),
    entry(
      'maternity-allowance',
      '剖宫产等难产增加天数',
      `${MATERNITY_ALLOWANCE_POLICY.cesareanExtraDays} 天`,
      maternitySource,
    ),
    entry(
      'maternity-allowance',
      '多胞胎每多一胎增加天数',
      `${MATERNITY_ALLOWANCE_POLICY.multiplesExtraDaysPerBaby} 天`,
      maternitySource,
    ),
    entry(
      'maternity-allowance',
      '单位月平均工资默认值',
      money(MATERNITY_ALLOWANCE_POLICY.defaultUnitAverageWage),
      maternitySource,
    ),
  );

  // 失业保险金
  const unemploymentSource = UNEMPLOYMENT_BENEFIT_POLICY.source;
  entries.push(
    entry(
      'unemployment-benefit',
      '最低累计缴费年限',
      `${UNEMPLOYMENT_BENEFIT_POLICY.minContributionYears} 年`,
      unemploymentSource,
    ),
  );
  for (const tier of UNEMPLOYMENT_BENEFIT_POLICY.tiers) {
    const range =
      tier.maxYears === null
        ? `满 ${tier.minYears} 年以上`
        : `满 ${tier.minYears} 年不足 ${tier.maxYears} 年`;
    entries.push(
      entry(
        'unemployment-benefit',
        '领取月数分档',
        `${range}：最长 ${tier.months} 个月`,
        unemploymentSource,
      ),
    );
  }
  entries.push(
    entry(
      'unemployment-benefit',
      '当地月标准参考值',
      `${money(UNEMPLOYMENT_BENEFIT_POLICY.defaultMonthlyStandard)}/月`,
      unemploymentSource,
    ),
  );

  // 工伤赔偿
  const workInjurySource = WORK_INJURY_POLICY.source;
  for (const [level, months] of Object.entries(WORK_INJURY_POLICY.monthRatios)) {
    entries.push(
      entry('work-injury', `${level} 级伤残补助金月数`, `${months} 个月`, workInjurySource),
    );
  }
  entries.push(
    entry(
      'work-injury',
      '本人工资保底/封顶比例',
      `社平工资的 ${percent(WORK_INJURY_POLICY.wageFloorRatio * 100)} ~ ${percent(WORK_INJURY_POLICY.wageCeilingRatio * 100)}`,
      workInjurySource,
    ),
  );

  // 医保个人账户
  const accountSource = MEDICAL_ACCOUNT_POLICY.source;
  entries.push(
    entry(
      'medical-account',
      '在职个人缴费划入比例',
      percent(MEDICAL_ACCOUNT_POLICY.personalRate),
      accountSource,
      MEDICAL_ACCOUNT_POLICY.note,
    ),
    entry(
      'medical-account',
      '单位缴费划入比例默认值',
      percent(MEDICAL_ACCOUNT_POLICY.defaultUnitRate),
      accountSource,
    ),
    entry(
      'medical-account',
      '退休人员月定额划入参考值',
      `${money(MEDICAL_ACCOUNT_POLICY.defaultRetireMonthly)}/月`,
      accountSource,
    ),
  );

  return entries;
}

/** 城市参数条目：10 城关键参数 */
function buildCityEntries(): ParamEntry[] {
  const entries: ParamEntry[] = [];
  for (const city of Object.values(CITIES)) {
    const source = city.sources.join('；');
    const { medical, housingFund, settlement } = city.params;
    entries.push(
      entry(
        city.city,
        '医保门诊起付线',
        medical.deductible === null ? '未核实' : `${money(medical.deductible)}/年`,
        source,
        medical.note,
      ),
      entry(
        city.city,
        '三级医院报销比例',
        medical.rates.level3 === null ? '未核实' : percent(medical.rates.level3),
        source,
      ),
      entry(
        city.city,
        '公积金家庭贷款上限',
        housingFund.maxLoan === null ? '未核实' : `${Math.round(housingFund.maxLoan / 10000)} 万`,
        source,
      ),
      entry(
        city.city,
        '租房提取月限额',
        housingFund.rentWithdrawMonthlyCap === null
          ? '按缴存额比例或未核实'
          : `${money(housingFund.rentWithdrawMonthlyCap)}/月`,
        source,
      ),
      entry(
        city.city,
        '上年度社平工资',
        city.params.socialAverageWage === null
          ? '未核实'
          : `${money(city.params.socialAverageWage)}/月`,
        source,
      ),
      entry(
        city.city,
        '落户标准分',
        settlement === null || settlement.passScore === null
          ? '不适用/未收录'
          : `${settlement.passScore} 分`,
        source,
      ),
      entry(
        city.city,
        '可信度',
        CONFIDENCE_LABELS[city.confidence],
        source,
        city.notes[0],
      ),
    );
  }
  return entries;
}

let policyCache: ParamEntry[] | null = null;
let cityCache: ParamEntry[] | null = null;

/** 获取全国政策参数条目（覆盖 15 个计算器） */
export function getPolicyParamEntries(): ParamEntry[] {
  if (policyCache === null) policyCache = buildPolicyEntries();
  return policyCache;
}

/** 获取 10 城关键参数条目 */
export function getCityParamEntries(): ParamEntry[] {
  if (cityCache === null) cityCache = buildCityEntries();
  return cityCache;
}
