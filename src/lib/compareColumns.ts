/** 各计算器的方案对比列定义（表格行 = 指标，列 = 方案） */
import type { CalcSnapshot } from '../types';
import { MEDICAL_POLICIES, SUBSIDY_RULES } from '../data/policies';
import { formatMoney, formatPercent } from './format';
import { pickLineValue, toNumber } from './snapshot';

export type DiffKind = 'money' | 'number' | 'percent';

export interface CompareColumn {
  label: string;
  /** 从快照中取得的展示文本 */
  value: (snapshot: CalcSnapshot) => string;
  /** 数值列类型；设置后参与差异计算 */
  diff?: DiffKind;
  /** 差异单位（仅 number 类型使用，如「年」「岁」） */
  unit?: string;
}

const REGION_NAMES: Record<string, string> = Object.fromEntries(
  Object.entries(MEDICAL_POLICIES).map(([key, policy]) => [key, policy.region]),
);

const LEVEL_NAMES: Record<string, string> = {
  '1': '一级及以下',
  '2': '二级',
  '3': '三级',
};

const METHOD_NAMES: Record<string, string> = {
  'equal-payment': '等额本息',
  'equal-principal': '等额本金',
};

export const MEDICAL_COLUMNS: CompareColumn[] = [
  { label: '参保地', value: (s) => REGION_NAMES[String(s.input.region)] ?? '—' },
  { label: '医院等级', value: (s) => LEVEL_NAMES[String(s.input.level)] ?? '—' },
  {
    label: '目录内费用',
    value: (s) => formatMoney(toNumber(s.input.eligibleAmount)),
    diff: 'money',
  },
  { label: '起付线抵扣', value: (s) => pickLineValue(s, '本次抵扣起付线'), diff: 'money' },
  { label: '报销比例', value: (s) => pickLineValue(s, '报销比例'), diff: 'percent' },
  { label: '本次报销', value: (s) => s.outcome.primaryValue, diff: 'money' },
  { label: '个人自付', value: (s) => pickLineValue(s, '个人自付'), diff: 'money' },
];

export const HOUSING_FUND_COLUMNS: CompareColumn[] = [
  { label: '贷款金额', value: (s) => formatMoney(toNumber(s.input.loanAmount)), diff: 'money' },
  { label: '贷款年限', value: (s) => `${toNumber(s.input.years)} 年`, diff: 'number', unit: '年' },
  {
    label: '公积金利率',
    value: (s) => formatPercent(toNumber(s.input.fundRate), 2),
    diff: 'percent',
  },
  {
    label: '商贷利率',
    value: (s) => formatPercent(toNumber(s.input.commercialRate), 2),
    diff: 'percent',
  },
  { label: '还款方式', value: (s) => METHOD_NAMES[String(s.input.method)] ?? '—' },
  { label: '月供（首月）', value: (s) => s.outcome.primaryValue, diff: 'money' },
  { label: '公积金总利息', value: (s) => pickLineValue(s, '公积金·总利息'), diff: 'money' },
  { label: '节省利息', value: (s) => pickLineValue(s, '节省利息'), diff: 'money' },
];

export const INCOME_TAX_COLUMNS: CompareColumn[] = [
  {
    label: '年度综合所得',
    value: (s) => formatMoney(toNumber(s.input.annualIncome)),
    diff: 'money',
  },
  {
    label: '三险一金',
    value: (s) => formatMoney(toNumber(s.input.socialInsurance)),
    diff: 'money',
  },
  {
    label: '专项附加扣除',
    value: (s) => formatMoney(toNumber(s.input.specialDeductions)),
    diff: 'money',
  },
  { label: '应纳税所得额', value: (s) => pickLineValue(s, '应纳税所得额'), diff: 'money' },
  { label: '应纳税额', value: (s) => pickLineValue(s, '应纳税额'), diff: 'money' },
  {
    label: '应退/应补',
    value: (s) =>
      `${s.outcome.primaryLabel.includes('退税') ? '退' : '补'} ${s.outcome.primaryValue}`,
  },
];

export const SUBSIDY_COLUMNS: CompareColumn[] = [
  { label: '商品品类', value: (s) => SUBSIDY_RULES[String(s.input.category)]?.label ?? '—' },
  { label: '商品售价', value: (s) => formatMoney(toNumber(s.input.price)), diff: 'money' },
  {
    label: '能效要求',
    value: (s) => {
      const rule = SUBSIDY_RULES[String(s.input.category)];
      if (!rule?.requireFirstLevel) return '不要求';
      return s.input.firstLevelEnergy ? '一级 ✓' : '非一级 ✗';
    },
  },
  { label: '补贴金额', value: (s) => pickLineValue(s, '补贴金额'), diff: 'money' },
  { label: '到手价', value: (s) => pickLineValue(s, '到手价'), diff: 'money' },
];

export const PENSION_COLUMNS: CompareColumn[] = [
  {
    label: '退休年龄',
    value: (s) => `${toNumber(s.input.retirementAge)} 岁`,
    diff: 'number',
    unit: '岁',
  },
  {
    label: '缴费年限',
    value: (s) => `${toNumber(s.input.contributionYears)} 年`,
    diff: 'number',
    unit: '年',
  },
  {
    label: '平均缴费指数',
    value: (s) => toNumber(s.input.contributionIndex).toFixed(2),
    diff: 'number',
  },
  {
    label: '社平工资',
    value: (s) => formatMoney(toNumber(s.input.localAverageWage)),
    diff: 'money',
  },
  { label: '基础养老金', value: (s) => pickLineValue(s, '基础养老金'), diff: 'money' },
  { label: '个人账户养老金', value: (s) => pickLineValue(s, '个人账户养老金'), diff: 'money' },
  { label: '月养老金合计', value: (s) => s.outcome.primaryValue, diff: 'money' },
];

const LTC_LEVEL_NAMES: Record<string, string> = {
  '0': '0 级（能力完好）',
  '1': '1 级（轻度）',
  '2': '2 级（中度）',
  '3': '3 级（重度）',
  '4': '4 级（极重度）',
  '5': '5 级（完全失能）',
};

const LTC_SERVICE_NAMES: Record<string, string> = {
  institution: '机构护理',
  home: '居家护理',
  community: '社区护理',
};

const LTC_INSURANCE_NAMES: Record<string, string> = {
  employee: '职工医保',
  resident: '居民医保',
};

const EDUCATION_NAMES: Record<string, string> = {
  college: '大专',
  bachelor: '本科（无学位）',
  bachelorDegree: '本科+学士',
  master: '硕士',
  doctor: '博士',
};

const TITLE_NAMES: Record<string, string> = {
  none: '无职称',
  level5: '五级技能',
  level4: '四级技能',
  level3: '三级技能',
  intermediate: '中级职称',
  senior: '高级职称',
};

const AWARD_NAMES: Record<string, string> = {
  none: '无表彰',
  municipalSpecial: '市级专项表彰',
  municipal: '市级综合表彰',
  provincial: '省部级及以上',
};

const SOCIAL_BASE_NAMES: Record<string, string> = {
  'below-0.8': '低于 0.8 倍',
  '0.8-1': '0.8–1 倍',
  '1-2': '1–2 倍',
  '2-3': '2–3 倍',
  '3-plus': '3 倍及以上',
};

const VIOLATION_NAMES: Record<string, string> = {
  none: '无',
  administrative: '行政拘留等',
  criminal: '刑事犯罪记录',
};

const PREPAY_STRATEGY_NAMES: Record<string, string> = {
  'shorten-term': '缩期',
  'reduce-payment': '减月供',
};

const WITHDRAW_SCENE_NAMES: Record<string, string> = {
  rent: '租房',
  purchase: '购房',
  mortgage: '还贷',
};

const WITHDRAW_CITY_NAMES: Record<string, string> = {
  shanghai: '上海',
  beijing: '北京',
  shenzhen: '深圳',
  other: '其他城市',
};

export const YEAR_END_BONUS_COLUMNS: CompareColumn[] = [
  { label: '年终奖', value: (s) => formatMoney(toNumber(s.input.bonus)), diff: 'money' },
  {
    label: '年度综合所得',
    value: (s) => formatMoney(toNumber(s.input.annualIncome)),
    diff: 'money',
  },
  { label: '单独计税合计', value: (s) => pickLineValue(s, '单独计税·合计税额'), diff: 'money' },
  {
    label: '并入综合所得合计',
    value: (s) => pickLineValue(s, '并入综合所得·合计税额'),
    diff: 'money',
  },
  { label: '两方案差额', value: (s) => pickLineValue(s, '两种方案差额'), diff: 'money' },
  { label: '推荐方案', value: (s) => pickLineValue(s, '推荐方案') },
];

export const LONG_TERM_CARE_COLUMNS: CompareColumn[] = [
  {
    label: '失能等级',
    value: (s) => LTC_LEVEL_NAMES[String(s.input.disabilityLevel)] ?? '—',
  },
  { label: '服务类型', value: (s) => LTC_SERVICE_NAMES[String(s.input.serviceType)] ?? '—' },
  { label: '参保类型', value: (s) => LTC_INSURANCE_NAMES[String(s.input.insuranceType)] ?? '—' },
  {
    label: '人均可支配收入',
    value: (s) => formatMoney(toNumber(s.input.perCapitaIncome)),
    diff: 'money',
  },
  { label: '年度支付上限', value: (s) => pickLineValue(s, '年度支付上限'), diff: 'money' },
  { label: '月报销额', value: (s) => s.outcome.primaryValue, diff: 'money' },
];

export const SETTLEMENT_COLUMNS: CompareColumn[] = [
  { label: '年龄', value: (s) => `${toNumber(s.input.age)} 岁`, diff: 'number', unit: '岁' },
  { label: '学历', value: (s) => EDUCATION_NAMES[String(s.input.education)] ?? '—' },
  {
    label: '社保年限',
    value: (s) => `${toNumber(s.input.socialYears)} 年`,
    diff: 'number',
    unit: '年',
  },
  {
    label: '社保基数',
    value: (s) => SOCIAL_BASE_NAMES[String(s.input.socialBaseTier)] ?? '—',
  },
  { label: '职称', value: (s) => TITLE_NAMES[String(s.input.title)] ?? '—' },
  { label: '表彰奖励', value: (s) => AWARD_NAMES[String(s.input.award)] ?? '—' },
  { label: '违法记录', value: (s) => VIOLATION_NAMES[String(s.input.violation)] ?? '—' },
  { label: '积分总分', value: (s) => s.outcome.primaryValue, diff: 'number', unit: '分' },
  { label: '距标准分', value: (s) => pickLineValue(s, '距标准分') },
];

export const MORTGAGE_PREPAY_COLUMNS: CompareColumn[] = [
  {
    label: '剩余本金',
    value: (s) => formatMoney(toNumber(s.input.remainingPrincipal)),
    diff: 'money',
  },
  {
    label: '剩余期数',
    value: (s) => `${toNumber(s.input.remainingMonths)} 个月`,
    diff: 'number',
    unit: '个月',
  },
  {
    label: '年利率',
    value: (s) => formatPercent(toNumber(s.input.annualRate), 2),
    diff: 'percent',
  },
  {
    label: '提前还款额',
    value: (s) => formatMoney(toNumber(s.input.prepayAmount)),
    diff: 'money',
  },
  { label: '优先方案', value: (s) => PREPAY_STRATEGY_NAMES[String(s.input.strategy)] ?? '—' },
  { label: '缩期节省利息', value: (s) => pickLineValue(s, '缩期·节省利息'), diff: 'money' },
  {
    label: '减月供节省利息',
    value: (s) => pickLineValue(s, '减月供·节省利息'),
    diff: 'money',
  },
];

export const HOUSING_FUND_WITHDRAW_COLUMNS: CompareColumn[] = [
  { label: '提取场景', value: (s) => WITHDRAW_SCENE_NAMES[String(s.input.scene)] ?? '—' },
  { label: '城市', value: (s) => WITHDRAW_CITY_NAMES[String(s.input.city)] ?? '—' },
  {
    label: '账户余额',
    value: (s) => formatMoney(toNumber(s.input.balance)),
    diff: 'money',
  },
  { label: '计算上限', value: (s) => pickLineValue(s, '计算上限'), diff: 'money' },
  { label: '可提取额度', value: (s) => s.outcome.primaryValue, diff: 'money' },
  { label: '提取后余额', value: (s) => pickLineValue(s, '提取后余额'), diff: 'money' },
];

const DELIVERY_NAMES: Record<string, string> = {
  natural: '顺产',
  cesarean: '剖宫产等难产',
};

const ACCOUNT_STATUS_NAMES: Record<string, string> = {
  active: '在职',
  retired: '退休',
};

export const MORTGAGE_RATE_COLUMNS: CompareColumn[] = [
  {
    label: '剩余本金',
    value: (s) => formatMoney(toNumber(s.input.remainingPrincipal)),
    diff: 'money',
  },
  {
    label: '剩余期数',
    value: (s) => `${toNumber(s.input.remainingMonths)} 个月`,
    diff: 'number',
    unit: '个月',
  },
  {
    label: '原执行利率',
    value: (s) => formatPercent(toNumber(s.input.oldRate), 2),
    diff: 'percent',
  },
  {
    label: '5 年期以上 LPR',
    value: (s) => formatPercent(toNumber(s.input.lpr), 2),
    diff: 'percent',
  },
  {
    label: '加点',
    value: (s) => `${toNumber(s.input.points)} 个基点`,
    diff: 'number',
    unit: '个基点',
  },
  { label: '新执行利率', value: (s) => pickLineValue(s, '新执行利率'), diff: 'percent' },
  { label: '原月供', value: (s) => pickLineValue(s, '原月供'), diff: 'money' },
  { label: '新月供', value: (s) => pickLineValue(s, '新月供'), diff: 'money' },
  { label: '月供差额', value: (s) => pickLineValue(s, '月供差额'), diff: 'money' },
  { label: '总利息差额', value: (s) => pickLineValue(s, '总利息差额'), diff: 'money' },
];

export const MATERNITY_ALLOWANCE_COLUMNS: CompareColumn[] = [
  {
    label: '单位月平均工资',
    value: (s) => formatMoney(toNumber(s.input.unitAverageWage)),
    diff: 'money',
  },
  {
    label: '产假天数',
    value: (s) => pickLineValue(s, '产假总天数'),
    diff: 'number',
    unit: '天',
  },
  { label: '分娩方式', value: (s) => DELIVERY_NAMES[String(s.input.deliveryType)] ?? '—' },
  {
    label: '胎数',
    value: (s) => `${toNumber(s.input.babies)} 胎`,
    diff: 'number',
    unit: '胎',
  },
  { label: '津贴总额', value: (s) => s.outcome.primaryValue, diff: 'money' },
  { label: '单位应补差额', value: (s) => pickLineValue(s, '单位应补差额'), diff: 'money' },
];

export const UNEMPLOYMENT_BENEFIT_COLUMNS: CompareColumn[] = [
  {
    label: '累计缴费年限',
    value: (s) => `${toNumber(s.input.contributionYears)} 年`,
    diff: 'number',
    unit: '年',
  },
  { label: '适用档次', value: (s) => pickLineValue(s, '适用档次') },
  {
    label: '最长可领月数',
    value: (s) => pickLineValue(s, '最长可领月数'),
    diff: 'number',
    unit: '个月',
  },
  {
    label: '当地月标准',
    value: (s) => formatMoney(toNumber(s.input.monthlyStandard)),
    diff: 'money',
  },
  { label: '可领失业金总额', value: (s) => s.outcome.primaryValue, diff: 'money' },
];

export const WORK_INJURY_COLUMNS: CompareColumn[] = [
  {
    label: '伤残等级',
    value: (s) => `${toNumber(s.input.disabilityLevel)} 级`,
    diff: 'number',
    unit: '级',
  },
  {
    label: '本人工资',
    value: (s) => formatMoney(toNumber(s.input.monthlyWage)),
    diff: 'money',
  },
  {
    label: '社平工资',
    value: (s) => formatMoney(toNumber(s.input.socialAverageWage)),
    diff: 'money',
  },
  { label: '计发用本人工资', value: (s) => pickLineValue(s, '计发用本人工资'), diff: 'money' },
  {
    label: '计发月数',
    value: (s) => pickLineValue(s, '计发月数'),
    diff: 'number',
    unit: '个月',
  },
  { label: '一次性伤残补助金', value: (s) => s.outcome.primaryValue, diff: 'money' },
];

export const MEDICAL_ACCOUNT_COLUMNS: CompareColumn[] = [
  { label: '参保状态', value: (s) => ACCOUNT_STATUS_NAMES[String(s.input.status)] ?? '—' },
  {
    label: '缴费基数',
    value: (s) => formatMoney(toNumber(s.input.contributionBase)),
    diff: 'money',
  },
  {
    label: '单位划入比例',
    value: (s) => formatPercent(toNumber(s.input.unitRate), 2),
    diff: 'percent',
  },
  { label: '每月划入合计', value: (s) => pickLineValue(s, '每月划入'), diff: 'money' },
  { label: '年度累计划入', value: (s) => pickLineValue(s, '年度累计划入'), diff: 'money' },
];
