import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcMedical } from '../lib/calculators';
import { MEDICAL_POLICIES } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { MEDICAL_COLUMNS } from '../lib/compareColumns';
import type { MedicalInput, MedicalRegion } from '../types';
import styles from './CalcPage.module.css';

const LEVELS: Array<{ value: 1 | 2 | 3; label: string }> = [
  { value: 1, label: '一级及以下（社区医院）' },
  { value: 2, label: '二级医院' },
  { value: 3, label: '三级医院' },
];

const REGION_VALUES = Object.keys(MEDICAL_POLICIES) as MedicalRegion[];

export default function MedicalPage(): ReactNode {
  const [region, setRegion] = useState<MedicalRegion>(() =>
    readSharedValue<MedicalRegion>('region', 'jiangxi', REGION_VALUES),
  );
  const [level, setLevel] = useState<1 | 2 | 3>(() =>
    readSharedValue<1 | 2 | 3>('level', 1, [1, 2, 3]),
  );
  const [eligibleAmount, setEligibleAmount] = useState(() =>
    readSharedValue('eligibleAmount', 500),
  );
  const [accumulatedDeductible, setAccumulatedDeductible] = useState(() =>
    readSharedValue('accumulatedDeductible', 0),
  );
  const [usedCap, setUsedCap] = useState(() => readSharedValue('usedCap', 0));
  const [retired, setRetired] = useState(() => readSharedValue('retired', false));
  const { snapshots, save, remove, clear } = useCalcHistory('medical');

  const input: MedicalInput = {
    region,
    level,
    eligibleAmount,
    accumulatedDeductible,
    usedCap,
    retired,
  };
  const outcome = useMemo(
    () => calcMedical(input),
    [region, level, eligibleAmount, accumulatedDeductible, usedCap, retired],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="医保门诊报销计算"
        desc="按参保地起付线、医院等级报销比例与年度限额三段式计算。年度累计起付线会跨次累计，请填写本年度已消耗部分。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <Field label="参保地">
            <select value={region} onChange={(e) => setRegion(e.target.value as MedicalRegion)}>
              {Object.entries(MEDICAL_POLICIES).map(([key, p]) => (
                <option key={key} value={key}>
                  {p.region}
                </option>
              ))}
            </select>
          </Field>

          <Field label="医院等级">
            <select value={level} onChange={(e) => setLevel(Number(e.target.value) as 1 | 2 | 3)}>
              {LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </Field>

          <NumberField
            label="本次医保目录内费用"
            value={eligibleAmount}
            onChange={setEligibleAmount}
            suffix="元"
            step={10}
            hint="不含自费药与自费项目"
          />
          <NumberField
            label="本年度已累计达到起付线"
            value={accumulatedDeductible}
            onChange={setAccumulatedDeductible}
            suffix="元"
            step={10}
            hint="首次就诊填 0"
          />
          <NumberField
            label="本年度已使用报销额度"
            value={usedCap}
            onChange={setUsedCap}
            suffix="元"
            step={10}
          />

          <label className={styles.check}>
            <input
              type="checkbox"
              checked={retired}
              onChange={(e) => setRetired(e.target.checked)}
            />
            <span>退休人员（部分统筹地区比例上浮）</span>
          </label>
        </section>

        <section className={styles.result} aria-label="计算结果">
          <SavePlanBar count={snapshots.length} onSave={() => save(input, outcome)}>
            <ShareButton input={input} />
          </SavePlanBar>
          <CalcResult outcome={outcome} />
        </section>
      </div>

      <ComparePanel
        calculatorKey="medical"
        title="医保报销方案对比"
        columns={MEDICAL_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}
