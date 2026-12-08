import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcUnemploymentBenefit } from '../lib/calculators';
import { UNEMPLOYMENT_BENEFIT_POLICY } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { UNEMPLOYMENT_BENEFIT_COLUMNS } from '../lib/compareColumns';
import type { UnemploymentBenefitInput } from '../types';
import styles from './CalcPage.module.css';

export default function UnemploymentBenefitPage(): ReactNode {
  const [contributionYears, setContributionYears] = useState(() =>
    readSharedValue('contributionYears', 6),
  );
  const [monthlyStandard, setMonthlyStandard] = useState(() =>
    readSharedValue('monthlyStandard', UNEMPLOYMENT_BENEFIT_POLICY.defaultMonthlyStandard),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('unemployment-benefit');

  const input: UnemploymentBenefitInput = { contributionYears, monthlyStandard };
  const outcome = useMemo(
    () => calcUnemploymentBenefit(input),
    [contributionYears, monthlyStandard],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="失业保险金测算"
        desc="按《社会保险法》第四十六条的缴费年限分档确定最长领取月数：满 1 年不足 5 年最长 12 个月、满 5 年不足 10 年最长 18 个月、10 年以上最长 24 个月；总额 = 月数 × 当地月标准。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <NumberField
            label="累计缴费年限"
            value={contributionYears}
            onChange={setContributionYears}
            suffix="年"
            step={0.5}
            hint="失业前累计缴纳失业保险的年限"
          />
          <NumberField
            label="当地月发放标准"
            value={monthlyStandard}
            onChange={setMonthlyStandard}
            suffix="元/月"
            step={100}
            hint="参考值，请填参保地现行标准"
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
        calculatorKey="unemployment-benefit"
        title="失业保险金方案对比"
        columns={UNEMPLOYMENT_BENEFIT_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}