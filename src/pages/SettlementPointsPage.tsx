import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcSettlementPoints } from '../lib/calculators';
import { SETTLEMENT_POLICY } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { SETTLEMENT_COLUMNS } from '../lib/compareColumns';
import type {
  AwardLevel,
  EducationLevel,
  SettlementPointsInput,
  SocialBaseTier,
  TitleLevel,
  ViolationLevel,
} from '../types';
import styles from './CalcPage.module.css';

const EDUCATIONS: Array<{ value: EducationLevel; label: string }> = [
  { value: 'college', label: '大专（50 分）' },
  { value: 'bachelor', label: '本科无学位（60 分）' },
  { value: 'bachelorDegree', label: '本科 + 学士学位（90 分）' },
  { value: 'master', label: '硕士（100 分）' },
  { value: 'doctor', label: '博士（110 分）' },
];

const TITLES: Array<{ value: TitleLevel; label: string }> = [
  { value: 'none', label: '无职称/技能等级' },
  { value: 'level5', label: '五级技能（15 分）' },
  { value: 'level4', label: '四级技能（30 分）' },
  { value: 'level3', label: '三级技能（60 分）' },
  { value: 'intermediate', label: '二级或中级职称（100 分）' },
  { value: 'senior', label: '一级或高级职称（140 分）' },
];

const AWARDS: Array<{ value: AwardLevel; label: string }> = [
  { value: 'none', label: '无表彰' },
  { value: 'municipalSpecial', label: '市级专项性表彰（30 分）' },
  { value: 'municipal', label: '市级综合性表彰（60 分）' },
  { value: 'provincial', label: '省部级及以上（110 分）' },
];

const SOCIAL_BASE_TIERS: Array<{ value: SocialBaseTier; label: string }> = [
  { value: 'below-0.8', label: '低于 0.8 倍（0 分）' },
  { value: '0.8-1', label: '0.8–1 倍（25 分）' },
  { value: '1-2', label: '1–2 倍（50 分）' },
  { value: '2-3', label: '2–3 倍（100 分）' },
  { value: '3-plus', label: '3 倍及以上（120 分）' },
];

const VIOLATIONS: Array<{ value: ViolationLevel; label: string }> = [
  { value: 'none', label: '无违法记录' },
  { value: 'administrative', label: '5 年内行政拘留等（-50 分）' },
  { value: 'criminal', label: '一般刑事犯罪记录（-150 分）' },
];

const EDUCATION_VALUES = EDUCATIONS.map((item) => item.value);
const TITLE_VALUES = TITLES.map((item) => item.value);
const AWARD_VALUES = AWARDS.map((item) => item.value);
const SOCIAL_BASE_VALUES = SOCIAL_BASE_TIERS.map((item) => item.value);
const VIOLATION_VALUES = VIOLATIONS.map((item) => item.value);

export default function SettlementPointsPage(): ReactNode {
  const [age, setAge] = useState(() => readSharedValue('age', 35));
  const [education, setEducation] = useState<EducationLevel>(() =>
    readSharedValue<EducationLevel>('education', 'bachelor', EDUCATION_VALUES),
  );
  const [socialYears, setSocialYears] = useState(() => readSharedValue('socialYears', 8));
  const [socialBaseTier, setSocialBaseTier] = useState<SocialBaseTier>(() =>
    readSharedValue<SocialBaseTier>('socialBaseTier', 'below-0.8', SOCIAL_BASE_VALUES),
  );
  const [title, setTitle] = useState<TitleLevel>(() =>
    readSharedValue<TitleLevel>('title', 'none', TITLE_VALUES),
  );
  const [taxPaid, setTaxPaid] = useState(() => readSharedValue('taxPaid', 0));
  const [award, setAward] = useState<AwardLevel>(() =>
    readSharedValue<AwardLevel>('award', 'none', AWARD_VALUES),
  );
  const [violation, setViolation] = useState<ViolationLevel>(() =>
    readSharedValue<ViolationLevel>('violation', 'none', VIOLATION_VALUES),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('settlement-points');

  const input: SettlementPointsInput = {
    age,
    education,
    socialYears,
    socialBaseTier,
    title,
    taxPaid,
    award,
    violation,
  };
  const outcome = useMemo(
    () => calcSettlementPoints(input),
    [age, education, socialYears, socialBaseTier, title, taxPaid, award, violation],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="落户积分计算"
        desc={`以上海居住证积分为参考基准，标准分 ${SETTLEMENT_POLICY.standardScore} 分：年龄、学历（与职称二选一取高）、社保年限与社保基数为基础指标，纳税、表彰为加分项，违法记录减分。`}
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <NumberField label="年龄" value={age} onChange={setAge} suffix="岁" step={1} />
          <Field label="最高学历">
            <select
              value={education}
              onChange={(e) => setEducation(e.target.value as EducationLevel)}
            >
              {EDUCATIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <NumberField
            label="社保累计缴纳年限"
            value={socialYears}
            onChange={setSocialYears}
            suffix="年"
            step={1}
            hint="每满 1 年 3 分，不足 1 年不计"
          />
          <Field label="社保基数档位">
            <select
              value={socialBaseTier}
              onChange={(e) => setSocialBaseTier(e.target.value as SocialBaseTier)}
            >
              {SOCIAL_BASE_TIERS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="职称 / 技能等级（与学历取高）">
            <select value={title} onChange={(e) => setTitle(e.target.value as TitleLevel)}>
              {TITLES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <NumberField
            label="近 3 年累计纳税额"
            value={taxPaid}
            onChange={setTaxPaid}
            suffix="元"
            step={10000}
            hint="每满 10 万元加 10 分，最高 100 分"
          />
          <Field label="表彰奖励">
            <select value={award} onChange={(e) => setAward(e.target.value as AwardLevel)}>
              {AWARDS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="违法记录">
            <select
              value={violation}
              onChange={(e) => setViolation(e.target.value as ViolationLevel)}
            >
              {VIOLATIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
        </section>

        <section className={styles.result} aria-label="计算结果">
          <SavePlanBar count={snapshots.length} onSave={() => save(input, outcome)}>
            <ShareButton input={input} />
          </SavePlanBar>
          <CalcResult outcome={outcome} />
        </section>
      </div>

      <ComparePanel
        calculatorKey="settlement-points"
        title="落户积分方案对比"
        columns={SETTLEMENT_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}