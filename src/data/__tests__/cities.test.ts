import { describe, it, expect } from 'vitest';
import {
  CITIES,
  CITY_DATA_VERSION,
  getCity,
  listCities,
  type CityParams,
  type Confidence,
} from '../cities';
import shanghaiJson from '../cities/shanghai.json';
import beijingJson from '../cities/beijing.json';
import guangzhouJson from '../cities/guangzhou.json';
import shenzhenJson from '../cities/shenzhen.json';
import hangzhouJson from '../cities/hangzhou.json';
import chengduJson from '../cities/chengdu.json';
import nanjingJson from '../cities/nanjing.json';
import wuhanJson from '../cities/wuhan.json';
import xianJson from '../cities/xian.json';
import chongqingJson from '../cities/chongqing.json';

const CONFIDENCE_LEVELS: Confidence[] = ['high', 'medium', 'estimate'];

const CITY_FILES: Array<{ file: string; data: CityParams }> = [
  { file: 'shanghai.json', data: shanghaiJson as unknown as CityParams },
  { file: 'beijing.json', data: beijingJson as unknown as CityParams },
  { file: 'guangzhou.json', data: guangzhouJson as unknown as CityParams },
  { file: 'shenzhen.json', data: shenzhenJson as unknown as CityParams },
  { file: 'hangzhou.json', data: hangzhouJson as unknown as CityParams },
  { file: 'chengdu.json', data: chengduJson as unknown as CityParams },
  { file: 'nanjing.json', data: nanjingJson as unknown as CityParams },
  { file: 'wuhan.json', data: wuhanJson as unknown as CityParams },
  { file: 'xian.json', data: xianJson as unknown as CityParams },
  { file: 'chongqing.json', data: chongqingJson as unknown as CityParams },
];

/** 第二批新增 5 城 */
const NEW_CITY_IDS = ['chengdu', 'nanjing', 'wuhan', 'xian', 'chongqing'] as const;

const NEW_CITIES = CITY_FILES.filter((entry) =>
  (NEW_CITY_IDS as readonly string[]).includes(entry.data.city),
);

function byId(id: string): CityParams {
  const found = CITY_FILES.find((entry) => entry.data.city === id);
  if (!found) throw new Error(`城市参数缺失：${id}`);
  return found.data;
}

/** 递归收集 JSON 中的全部数值字段，用于 NaN / 负数校验 */
function numbersIn(value: unknown, path = ''): Array<{ path: string; value: number }> {
  if (typeof value === 'number') return [{ path, value }];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => numbersIn(item, `${path}[${index}]`));
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      numbersIn(child, path ? `${path}.${key}` : key),
    );
  }
  return [];
}

describe('城市参数库 · 目录与结构', () => {
  it('城市目录只包含 10 个 JSON 与加载器 index.ts', () => {
    const jsonFiles = Object.keys(import.meta.glob('../cities/*.json'))
      .map((path) => path.split('/').pop())
      .sort();
    expect(jsonFiles).toEqual([
      'beijing.json',
      'chengdu.json',
      'chongqing.json',
      'guangzhou.json',
      'hangzhou.json',
      'nanjing.json',
      'shanghai.json',
      'shenzhen.json',
      'wuhan.json',
      'xian.json',
    ]);
    expect(Object.keys(import.meta.glob('../cities/index.ts'))).toHaveLength(1);
  });

  it('每个城市具备必需字段，且 city 与文件名一致', () => {
    for (const { file, data } of CITY_FILES) {
      expect(data.city, file).toBe(file.replace(/\.json$/, ''));
      expect(typeof data.name, file).toBe('string');
      expect(data.name.length, file).toBeGreaterThan(0);
      expect(Array.isArray(data.sources), file).toBe(true);
      expect(Array.isArray(data.notes), file).toBe(true);
      expect(data.params, file).toBeTypeOf('object');
    }
  });

  it('params 的六个分项齐全（settlement / longTermCare 可为 null）', () => {
    for (const { file, data } of CITY_FILES) {
      expect(Object.keys(data.params).sort(), file).toEqual([
        'housingFund',
        'incomeTax',
        'longTermCare',
        'medical',
        'settlement',
        'socialAverageWage',
      ]);
    }
  });

  it('version 与 updatedAt 格式合法，版本与 CITY_DATA_VERSION 一致', () => {
    for (const { file, data } of CITY_FILES) {
      expect(data.version, file).toBe(CITY_DATA_VERSION);
      expect(data.version, file).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
      expect(data.updatedAt, file).toMatch(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
      expect(Number.isNaN(Date.parse(data.updatedAt)), file).toBe(false);
    }
  });

  it('每个城市至少 3 条非空来源', () => {
    for (const { file, data } of CITY_FILES) {
      expect(data.sources.length, file).toBeGreaterThanOrEqual(3);
      for (const source of data.sources) {
        expect(typeof source, file).toBe('string');
        expect(source.trim().length, file).toBeGreaterThan(0);
      }
    }
  });

  it('每个城市都有 notes，且全部为非空字符串', () => {
    for (const { file, data } of CITY_FILES) {
      expect(data.notes.length, file).toBeGreaterThan(0);
      for (const note of data.notes) {
        expect(typeof note, file).toBe('string');
        expect(note.trim().length, file).toBeGreaterThan(0);
      }
    }
  });

  it('confidence 取值合法', () => {
    for (const { file, data } of CITY_FILES) {
      expect(CONFIDENCE_LEVELS, file).toContain(data.confidence);
    }
    for (const city of listCities()) {
      expect(CONFIDENCE_LEVELS).toContain(city.confidence);
    }
  });
});

describe('城市参数库 · 医保', () => {
  it('医保参数取值范围合理', () => {
    for (const { file, data } of CITY_FILES) {
      const medical = data.params.medical;
      expect(medical.note.trim().length, file).toBeGreaterThan(0);

      if (medical.deductible !== null) {
        expect(medical.deductible, file).toBeGreaterThan(0);
        expect(medical.deductible, file).toBeLessThanOrEqual(5000);
      }

      const rates: Array<[string, number | null]> = [
        ['level1', medical.rates.level1],
        ['level2', medical.rates.level2],
        ['level3', medical.rates.level3],
      ];
      for (const [level, rate] of rates) {
        if (rate !== null) {
          expect(rate, `${file}:${level}`).toBeGreaterThan(0);
          expect(rate, `${file}:${level}`).toBeLessThanOrEqual(100);
        }
      }
      if (medical.rates.level1 !== null && medical.rates.level3 !== null) {
        // 低等级医院报销比例不应低于高等级医院
        expect(medical.rates.level1, file).toBeGreaterThanOrEqual(medical.rates.level3);
      }

      if (medical.cap !== null) expect(medical.cap, file).toBeGreaterThan(0);
      if (medical.retiredBonus !== null) {
        expect(medical.retiredBonus, file).toBeGreaterThanOrEqual(0);
        expect(medical.retiredBonus, file).toBeLessThanOrEqual(20);
      }
    }
  });

  it('上海医保口径与既有 policies.json 保持一致', () => {
    const medical = byId('shanghai').params.medical;
    expect(medical.deductible).toBe(500);
    expect(medical.rates).toEqual({ level1: 80, level2: 75, level3: 70 });
    expect(medical.cap).toBe(670000);
  });
});

describe('城市参数库 · 公积金', () => {
  it('利率为 2.6% 且额度字段自洽', () => {
    for (const { file, data } of CITY_FILES) {
      const fund = data.params.housingFund;
      expect(fund.rate, file).toBe(2.6);

      for (const [name, amount] of [
        ['maxLoan', fund.maxLoan],
        ['maxLoanSingle', fund.maxLoanSingle],
        ['maxLoanWithSupplement', fund.maxLoanWithSupplement],
      ] as Array<[string, number | null]>) {
        if (amount !== null) {
          expect(amount, `${file}:${name}`).toBeGreaterThan(0);
          expect(amount, `${file}:${name}`).toBeLessThanOrEqual(5000000);
        }
      }

      if (fund.maxLoan !== null && fund.maxLoanWithSupplement !== null) {
        expect(fund.maxLoanWithSupplement, file).toBeGreaterThanOrEqual(fund.maxLoan);
      }
      if (fund.rentWithdrawMonthlyCap !== null) {
        expect(fund.rentWithdrawMonthlyCap, file).toBeGreaterThan(0);
        expect(fund.rentWithdrawMonthlyCap, file).toBeLessThanOrEqual(10000);
      }
    }
  });

  it('公布单人额度的城市，单人额度低于家庭额度', () => {
    for (const id of ['guangzhou', 'shenzhen', 'hangzhou']) {
      const fund = byId(id).params.housingFund;
      const single = fund.maxLoanSingle;
      const family = fund.maxLoan;
      expect(single === null || family === null, id).toBe(false);
      if (single === null || family === null) continue;
      expect(single, id).toBeLessThan(family);
    }
  });
});

describe('城市参数库 · 个税与社平工资', () => {
  it('个税专项附加扣除为全国统一口径（2023 年提高后标准）', () => {
    for (const { file, data } of CITY_FILES) {
      expect(data.params.incomeTax.basicDeduction, file).toBe(60000);
      const special = data.params.incomeTax.specialDeductions;
      expect(special.childEducation, file).toBe(24000);
      expect(special.infantCare, file).toBe(24000);
      expect(special.elderCareOnly, file).toBe(36000);
      expect(special.elderCareShared, file).toBe(18000);
      expect(special.housingLoan, file).toBe(12000);
      expect(special.continuingEducation, file).toBe(4800);
      expect(special.certificate, file).toBe(3600);
      expect(special.housingRent, file).toEqual({ tier1: 18000, tier2: 13200, tier3: 9600 });
    }
  });

  it('社平工资取值合理，上海/北京与公开口径一致', () => {
    for (const { file, data } of CITY_FILES) {
      const wage = data.params.socialAverageWage;
      if (wage !== null) {
        expect(wage, file).toBeGreaterThan(5000);
        expect(wage, file).toBeLessThan(30000);
      }
    }
    expect(byId('shanghai').params.socialAverageWage).toBe(12183);
    expect(byId('beijing').params.socialAverageWage).toBe(11761);
  });
});

describe('城市参数库 · 积分落户', () => {
  it('上海为完整的 120 分制积分参数', () => {
    const settlement = byId('shanghai').params.settlement;
    expect(settlement).not.toBeNull();
    if (settlement === null) return;
    expect(settlement.passScore).toBe(120);
    expect(settlement.age).toEqual({ full: 30, maxAge: 43, decrementPerYear: 2 });
    expect(settlement.education).toEqual({ college: 50, bachelor: 60, master: 100, phd: 110 });
    expect(settlement.socialInsurancePerYear).toBe(3);
    expect(settlement.title).toEqual({ intermediate: 100, senior: 140 });
  });

  it('其他城市 settlement 为 null 并在 notes 说明原因', () => {
    for (const id of ['beijing', 'guangzhou', 'shenzhen', 'hangzhou']) {
      const city = byId(id);
      expect(city.params.settlement, id).toBeNull();
      expect(
        city.notes.some((note) => note.includes('积分')),
        id,
      ).toBe(true);
    }
  });
});

describe('城市参数库 · 长护险与数值健康度', () => {
  it('长护险只在已收录城市存在，取值合理', () => {
    const shanghai = byId('shanghai').params.longTermCare;
    expect(shanghai).not.toBeNull();
    if (shanghai !== null) {
      expect(shanghai.note.trim().length).toBeGreaterThan(0);
      expect(shanghai.residentDisposableIncome).toBe(84834);
      expect(shanghai.reimbursementRate).toBeNull();
    }
    expect(byId('beijing').params.longTermCare).not.toBeNull();
    for (const id of ['guangzhou', 'shenzhen', 'hangzhou']) {
      expect(byId(id).params.longTermCare, id).toBeNull();
    }

    for (const { file, data } of CITY_FILES) {
      const care = data.params.longTermCare;
      if (care === null) continue;
      if (care.residentDisposableIncome !== null) {
        expect(care.residentDisposableIncome, file).toBeGreaterThan(10000);
      }
      const rate = care.reimbursementRate;
      if (rate !== null) {
        for (const [group, value] of [
          ['employee', rate.employee],
          ['resident', rate.resident],
        ] as Array<[string, number]>) {
          expect(value, `${file}:${group}`).toBeGreaterThan(0);
          expect(value, `${file}:${group}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('所有数值字段均为有限非负数（无 NaN / Infinity / 负数）', () => {
    for (const { file, data } of CITY_FILES) {
      const numbers = numbersIn(data.params);
      expect(numbers.length, file).toBeGreaterThan(10);
      for (const item of numbers) {
        expect(Number.isFinite(item.value), `${file}:${item.path}`).toBe(true);
        expect(item.value, `${file}:${item.path}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('城市参数库 · 加载器', () => {
  it('CITIES 与 JSON 一一对应（同一引用，未改写数据）', () => {
    expect(Object.keys(CITIES)).toHaveLength(10);
    for (const { data } of CITY_FILES) {
      expect(CITIES[data.city]).toBe(data);
      expect(getCity(data.city)).toBe(data);
    }
  });

  it('getCity 对未收录城市返回 undefined', () => {
    expect(getCity('atlantis')).toBeUndefined();
    expect(getCity('')).toBeUndefined();
    expect(getCity('SHANGHAI')).toBeUndefined();
  });

  it('listCities 返回 10 城，顺序与字段正确', () => {
    const list = listCities();
    expect(list.map((city) => city.id)).toEqual([
      'shanghai',
      'beijing',
      'guangzhou',
      'shenzhen',
      'hangzhou',
      'chengdu',
      'nanjing',
      'wuhan',
      'xian',
      'chongqing',
    ]);
    for (const city of list) {
      expect(city.name.length).toBeGreaterThan(0);
      expect(CONFIDENCE_LEVELS).toContain(city.confidence);
    }
  });

  it('城市 id 唯一', () => {
    const ids = CITY_FILES.map(({ data }) => data.city);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

/** 断言可选叶子字段必须显式为 number 或 null，不允许缺失或被省略 */
function assertExplicitLeaf(value: unknown, path: string, file: string): void {
  expect(value === null || typeof value === 'number', `${file}:${path}=${String(value)}`).toBe(true);
}

/** 递归检查对象中不存在 undefined 叶子 */
function findUndefined(value: unknown, path = ''): string[] {
  if (value === undefined) return [path];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    findUndefined(child, path ? `${path}.${key}` : key),
  );
}

describe('城市参数库 · 新增 5 城：目录与元数据', () => {
  it('新增 5 城均在 CITY_FILES 与注册表中，且 id 与文件名一致', () => {
    expect(NEW_CITIES).toHaveLength(5);
    expect(NEW_CITIES.map((entry) => entry.data.city).sort()).toEqual([...NEW_CITY_IDS].sort());
    for (const { file, data } of NEW_CITIES) {
      expect(data.city, file).toBe(file.replace(/\.json$/, ''));
      expect(CITIES[data.city], file).toBe(data);
    }
  });

  it('新增城市 id 为小写拼音，name 为非空中文', () => {
    for (const { file, data } of NEW_CITIES) {
      expect(data.city, file).toMatch(/^[a-z]+$/);
      expect(data.name, file).toMatch(/^[\u4e00-\u9fa5]{2,4}$/);
    }
  });

  it('新增城市 version 与 updatedAt 精确匹配本次发布口径', () => {
    for (const { file, data } of NEW_CITIES) {
      expect(data.version, file).toBe('2026-12');
      expect(data.updatedAt, file).toBe('2026-12-08');
      expect(data.version, file).toBe(CITY_DATA_VERSION);
    }
  });

  it('新增城市 confidence 合法，且不虚高为 high', () => {
    for (const { file, data } of NEW_CITIES) {
      expect(CONFIDENCE_LEVELS, file).toContain(data.confidence);
      expect(data.confidence, file).not.toBe('high');
    }
  });

  it('新增城市 notes 首条说明整体 confidence 判定依据', () => {
    for (const { file, data } of NEW_CITIES) {
      expect(data.notes[0], file).toContain('confidence');
      expect(data.notes[0], file).toContain(data.confidence);
    }
  });

  it('新增城市 sources 至少 3 条，且含官方来源线索', () => {
    const officialHint = /(政府|医疗保障局|人力资源和社会保障|公积金|统计局|国务院|文号|〔\d{4}〕)/;
    for (const { file, data } of NEW_CITIES) {
      expect(data.sources.length, file).toBeGreaterThanOrEqual(3);
      const joined = data.sources.join('\n');
      expect(officialHint.test(joined), file).toBe(true);
    }
  });
});

describe('城市参数库 · 新增 5 城：结构完整性', () => {
  it('六分项齐全且类型正确', () => {
    for (const { file, data } of NEW_CITIES) {
      const params = data.params;
      expect(Object.keys(params).sort(), file).toEqual([
        'housingFund',
        'incomeTax',
        'longTermCare',
        'medical',
        'settlement',
        'socialAverageWage',
      ]);
      expect(params.medical, file).toBeTypeOf('object');
      expect(params.housingFund, file).toBeTypeOf('object');
      expect(params.incomeTax, file).toBeTypeOf('object');
      expect(params.socialAverageWage, file).toBeTypeOf('number');
    }
  });

  it('必填字段全部存在（不依赖 undefined 兜底）', () => {
    for (const { file, data } of NEW_CITIES) {
      const medical = data.params.medical;
      for (const key of ['deductible', 'rates', 'cap', 'retiredBonus', 'note'] as const) {
        expect(medical, `${file}:medical.${key}`).toHaveProperty(key);
      }
      for (const key of ['level1', 'level2', 'level3'] as const) {
        expect(medical.rates, `${file}:rates.${key}`).toHaveProperty(key);
      }
      const fund = data.params.housingFund;
      for (const key of [
        'maxLoan',
        'maxLoanSingle',
        'maxLoanWithSupplement',
        'rate',
        'rentWithdrawMonthlyCap',
      ] as const) {
        expect(fund, `${file}:housingFund.${key}`).toHaveProperty(key);
      }
      expect(data.params.incomeTax).toHaveProperty('basicDeduction');
      expect(data.params.incomeTax).toHaveProperty('specialDeductions');
    }
  });

  it('可选叶子字段显式为 number 或 null，不存在 undefined', () => {
    for (const { file, data } of NEW_CITIES) {
      const medical = data.params.medical;
      assertExplicitLeaf(medical.deductible, 'medical.deductible', file);
      assertExplicitLeaf(medical.cap, 'medical.cap', file);
      assertExplicitLeaf(medical.retiredBonus, 'medical.retiredBonus', file);
      assertExplicitLeaf(medical.rates.level1, 'medical.rates.level1', file);
      assertExplicitLeaf(medical.rates.level2, 'medical.rates.level2', file);
      assertExplicitLeaf(medical.rates.level3, 'medical.rates.level3', file);

      const fund = data.params.housingFund;
      assertExplicitLeaf(fund.maxLoan, 'housingFund.maxLoan', file);
      assertExplicitLeaf(fund.maxLoanSingle, 'housingFund.maxLoanSingle', file);
      assertExplicitLeaf(fund.maxLoanWithSupplement, 'housingFund.maxLoanWithSupplement', file);
      assertExplicitLeaf(fund.rentWithdrawMonthlyCap, 'housingFund.rentWithdrawMonthlyCap', file);

      expect(findUndefined(data.params), file).toEqual([]);
    }
  });

  it('所有 null 叶子都在 notes 或分项 note 中给出原因', () => {
    const reasonHints: Record<string, RegExp> = {
      'medical.deductible': /起付/,
      'medical.cap': /限额/,
      'housingFund.maxLoanWithSupplement': /补充/,
      'housingFund.rentWithdrawMonthlyCap': /租房提取/,
      'settlement': /积分/,
      'longTermCare.reimbursementRate': /(支付比例|待遇|比例)/,
      'longTermCare.residentDisposableIncome': /可支配收入/,
    };

    for (const { file, data } of NEW_CITIES) {
      const nullPaths: string[] = [];
      const collect = (value: unknown, path: string): void => {
        if (value === null) {
          nullPaths.push(path);
          return;
        }
        if (typeof value !== 'object') return;
        for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
          collect(child, path ? `${path}.${key}` : key);
        }
      };
      collect(data.params, '');

      for (const path of nullPaths) {
        const hint = reasonHints[path];
        const haystack = [
          ...data.notes,
          data.params.medical.note,
          data.params.longTermCare?.note ?? '',
        ].join('\n');
        if (hint) {
          expect(hint.test(haystack), `${file}:${path} 缺少原因说明`).toBe(true);
        } else {
          expect(haystack.length, `${file}:${path}`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('城市参数库 · 新增 5 城：取值合理性', () => {
  it('医保起付线与比例在合理区间，且低等级不低于高等级', () => {
    for (const { file, data } of NEW_CITIES) {
      const { deductible, rates, retiredBonus } = data.params.medical;
      if (deductible !== null) {
        expect(deductible, file).toBeGreaterThan(0);
        expect(deductible, file).toBeLessThanOrEqual(1000);
      }
      for (const [level, rate] of Object.entries(rates)) {
        if (rate !== null) {
          expect(rate, `${file}:${level}`).toBeGreaterThan(0);
          expect(rate, `${file}:${level}`).toBeLessThanOrEqual(100);
        }
      }
      expect(rates.level1!, `${file}:level1>=level3`).toBeGreaterThanOrEqual(rates.level3!);
      if (retiredBonus !== null) {
        expect(retiredBonus, file).toBeGreaterThanOrEqual(0);
        expect(retiredBonus, file).toBeLessThanOrEqual(20);
      }
    }
  });

  it('医保 cap 若存在必须为正且不超过 60 万元', () => {
    for (const { file, data } of NEW_CITIES) {
      const cap = data.params.medical.cap;
      if (cap !== null) {
        expect(cap, file).toBeGreaterThan(0);
        expect(cap, file).toBeLessThanOrEqual(600000);
      }
    }
  });

  it('公积金利率为 2.6%，额度为正、单人低于家庭、不超过 500 万元', () => {
    for (const { file, data } of NEW_CITIES) {
      const fund = data.params.housingFund;
      expect(fund.rate, file).toBe(2.6);
      if (fund.maxLoan !== null) {
        expect(fund.maxLoan, file).toBeGreaterThan(0);
        expect(fund.maxLoan, file).toBeLessThanOrEqual(5000000);
      }
      if (fund.maxLoanSingle !== null && fund.maxLoan !== null) {
        expect(fund.maxLoanSingle, file).toBeLessThan(fund.maxLoan);
      }
      if (fund.maxLoanWithSupplement !== null && fund.maxLoan !== null) {
        expect(fund.maxLoanWithSupplement, file).toBeGreaterThanOrEqual(fund.maxLoan);
      }
    }
  });

  it('社平工资为有限正数且在 5000-30000 元/月 区间', () => {
    for (const { file, data } of NEW_CITIES) {
      const wage = data.params.socialAverageWage;
      expect(wage, file).not.toBeNull();
      expect(Number.isFinite(wage), file).toBe(true);
      expect(wage!, file).toBeGreaterThan(5000);
      expect(wage!, file).toBeLessThan(30000);
    }
  });

  it('个税专项附加扣除沿用全国统一口径', () => {
    for (const { file, data } of NEW_CITIES) {
      const special = data.params.incomeTax.specialDeductions;
      expect(data.params.incomeTax.basicDeduction, file).toBe(60000);
      expect(special.childEducation, file).toBe(24000);
      expect(special.infantCare, file).toBe(24000);
      expect(special.elderCareOnly, file).toBe(36000);
      expect(special.elderCareShared, file).toBe(18000);
      expect(special.housingLoan, file).toBe(12000);
      expect(special.continuingEducation, file).toBe(4800);
      expect(special.certificate, file).toBe(3600);
      expect(special.housingRent, file).toEqual({ tier1: 18000, tier2: 13200, tier3: 9600 });
    }
  });
});

describe('城市参数库 · 新增 5 城：加载器与具体口径', () => {
  it('getCity 可按新增城市 id 检索到同一个对象', () => {
    for (const id of NEW_CITY_IDS) {
      const city = getCity(id);
      expect(city, id).toBeDefined();
      expect(city!.city, id).toBe(id);
      expect(getCity(id.toUpperCase()), id).toBeUndefined();
    }
  });

  it('listCities 包含新增 5 城且 confidence 合法', () => {
    const list = listCities();
    const ids = list.map((city) => city.id);
    for (const id of NEW_CITY_IDS) {
      expect(ids, id).toContain(id);
      const entry = list.find((city) => city.id === id);
      expect(CONFIDENCE_LEVELS).toContain(entry!.confidence);
    }
    expect(list).toHaveLength(10);
  });

  it('成都医保取「三级 / 二级及以下」两档口径', () => {
    const city = byId('chengdu');
    expect(city.params.medical.deductible).toBe(200);
    expect(city.params.medical.rates).toEqual({ level1: 60, level2: 60, level3: 50 });
    expect(city.params.medical.retiredBonus).toBe(10);
    expect(city.params.socialAverageWage).toBe(7518);
    expect(city.params.housingFund.maxLoan).toBe(1200000);
    expect(city.params.housingFund.maxLoanSingle).toBe(800000);
  });

  it('南京门诊取消起付标准（deductible 显式 null）', () => {
    const city = byId('nanjing');
    expect(city.params.medical.deductible).toBeNull();
    expect(city.params.medical.note).toContain('取消');
    expect(city.notes.some((note) => note.includes('取消'))).toBe(true);
    expect(city.params.medical.rates.level1).toBeGreaterThan(
      city.params.medical.rates.level3!,
    );
  });

  it('武汉/西安/重庆医保级别比例与退休加成符合文号口径', () => {
    const wuhan = byId('wuhan').params.medical;
    expect(wuhan.deductible).toBe(700);
    expect(wuhan.rates).toEqual({ level1: 80, level2: 60, level3: 50 });
    expect(wuhan.cap).toBe(3500);

    const xian = byId('xian').params.medical;
    expect(xian.deductible).toBe(200);
    expect(xian.rates).toEqual({ level1: 70, level2: 60, level3: 50 });
    expect(xian.retiredBonus).toBe(5);

    const chongqing = byId('chongqing').params.medical;
    expect(chongqing.deductible).toBe(200);
    expect(chongqing.rates).toEqual({ level1: 60, level2: 60, level3: 50 });
    expect(chongqing.retiredBonus).toBe(10);
    expect(chongqing.cap).toBe(3000);
  });

  it('新增城市 settlement 均为 null 并在 notes 说明原因', () => {
    for (const id of NEW_CITY_IDS) {
      const city = byId(id);
      expect(city.params.settlement, id).toBeNull();
      expect(
        city.notes.some((note) => note.includes('积分')),
        id,
      ).toBe(true);
    }
  });

  it('长护险结构合法：比例在 0-1、收入为正或 null', () => {
    for (const { file, data } of NEW_CITIES) {
      const care = data.params.longTermCare;
      if (care === null) continue;
      expect(care.note.trim().length, file).toBeGreaterThan(0);
      if (care.residentDisposableIncome !== null) {
        expect(care.residentDisposableIncome, file).toBeGreaterThan(10000);
      }
      if (care.reimbursementRate !== null) {
        expect(care.reimbursementRate.employee, file).toBeGreaterThan(0);
        expect(care.reimbursementRate.employee, file).toBeLessThanOrEqual(1);
        expect(care.reimbursementRate.resident, file).toBeGreaterThan(0);
        expect(care.reimbursementRate.resident, file).toBeLessThanOrEqual(1);
      }
    }
  });

  it('新增城市数值健康：无 NaN / Infinity / 负数，且数值字段数量充足', () => {
    for (const { file, data } of NEW_CITIES) {
      const numbers = numbersIn(data.params);
      expect(numbers.length, file).toBeGreaterThan(10);
      for (const item of numbers) {
        expect(Number.isFinite(item.value), `${file}:${item.path}`).toBe(true);
        expect(item.value, `${file}:${item.path}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
