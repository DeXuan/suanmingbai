import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcPension } from '../lib/calculators';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { PENSION_COLUMNS } from '../lib/compareColumns';
import type { PensionInput } from '../types';
import styles from './CalcPage.module.css';

const RETIREMENT_AGES = [50, 55, 60] as const;

export default function PensionPage(): ReactNode {
  const [retirementAge, setRetirementAge] = useState<50 | 55 | 60>(() =>
    readSharedValue<50 | 55 | 60>('retirementAge', 60, RETIREMENT_AGES),
  );
  const [contributionYears, setContributionYears] = useState(() =>
    readSharedValue('contributionYears', 30),
  );
  const [contributionIndex, setContributionIndex] = useState(() =>
    readSharedValue('contributionIndex', 1),
  );
  const [localAverageWage, setLocalAverageWage] = useState(() =>
    readSharedValue('localAverageWage', 8000),
  );
  const [accountBalance, setAccountBalance] = useState(() =>
    readSharedValue('accountBalance', 150000),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('pension');

  const input: PensionInput = {
    retirementAge,
    contributionYears,
    contributionIndex,
    localAverageWage,
    accountBalance,
  };
  const outcome = useMemo(
    () => calcPension(input),
    [retirementAge, contributionYears, contributionIndex, localAverageWage, accountBalance],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="养老金测算"
        desc="按城镇职工基本养老金简化公式估算：基础养老金 + 个人账户养老金。结果不含过渡性养老金与历年调整。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <Field label="退休年龄">
            <select
              value={retirementAge}
              onChange={(e) => setRetirementAge(Number(e.target.value) as 50 | 55 | 60)}
            >
              <option value={50}>50 岁（计发 195 个月）</option>
              <option value={55}>55 岁（计发 170 个月）</option>
              <option value={60}>60 岁（计发 139 个月）</option>
            </select>
          </Field>

          <NumberField
            label="累计缴费年限"
            value={contributionYears}
            onChange={setContributionYears}
            suffix="年"
            min={1}
            max={45}
          />
          <NumberField
            label="平均缴费指数"
            value={contributionIndex}
            onChange={setContributionIndex}
            min={0.6}
            max={3}
            step={0.1}
            hint="0.6 ~ 3.0"
          />
          <NumberField
            label="当地上年度月平均工资"
            value={localAverageWage}
            onChange={setLocalAverageWage}
            suffix="元"
            step={100}
          />
          <NumberField
            label="个人账户余额"
            value={accountBalance}
            onChange={setAccountBalance}
            suffix="元"
            step={1000}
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
        calculatorKey="pension"
        title="养老金方案对比"
        columns={PENSION_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}
