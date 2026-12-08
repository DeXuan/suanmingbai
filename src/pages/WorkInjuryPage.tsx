import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcWorkInjury } from '../lib/calculators';
import { WORK_INJURY_POLICY } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { WORK_INJURY_COLUMNS } from '../lib/compareColumns';
import type { DisabilityLevel, WorkInjuryInput } from '../types';
import styles from './CalcPage.module.css';

const LEVELS: DisabilityLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export default function WorkInjuryPage(): ReactNode {
  const [disabilityLevel, setDisabilityLevel] = useState<DisabilityLevel>(() =>
    readSharedValue<DisabilityLevel>('disabilityLevel', 10, LEVELS),
  );
  const [monthlyWage, setMonthlyWage] = useState(() => readSharedValue('monthlyWage', 8000));
  const [socialAverageWage, setSocialAverageWage] = useState(() =>
    readSharedValue('socialAverageWage', 8000),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('work-injury');

  const input: WorkInjuryInput = { disabilityLevel, monthlyWage, socialAverageWage };
  const outcome = useMemo(
    () => calcWorkInjury(input),
    [disabilityLevel, monthlyWage, socialAverageWage],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="工伤赔偿计算"
        desc={`一次性伤残补助金 = 本人工资 × 月数，1~10 级对应 27/25/23/21/18/16/13/11/9/7 个月；本人工资按统筹地区职工平均工资 ${WORK_INJURY_POLICY.wageFloorRatio * 100}%~${WORK_INJURY_POLICY.wageCeilingRatio * 100}% 封顶保底。`}
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <Field label="伤残等级">
            <select
              value={disabilityLevel}
              onChange={(e) => setDisabilityLevel(Number(e.target.value) as DisabilityLevel)}
            >
              {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level} 级（{WORK_INJURY_POLICY.monthRatios[level]} 个月）
                </option>
              ))}
            </select>
          </Field>
          <NumberField
            label="本人工资"
            value={monthlyWage}
            onChange={setMonthlyWage}
            suffix="元/月"
            step={500}
            hint="受伤前 12 个月平均月缴费工资"
          />
          <NumberField
            label="统筹地区上年度职工月平均工资"
            value={socialAverageWage}
            onChange={setSocialAverageWage}
            suffix="元/月"
            step={500}
            hint="用于 60%~300% 封顶保底"
          />
        </section>

        <section className={styles.result} aria-label="计算结果">
          <SavePlanBar count={snapshots.length} onSave={() => save(input, outcome)}>
            <ShareButton input={input} />
          </SavePlanBar>
          <CalcResult outcome={outcome} />
        </section>
      </div>

      <ComparePanel
        calculatorKey="work-injury"
        title="工伤赔偿方案对比"
        columns={WORK_INJURY_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}