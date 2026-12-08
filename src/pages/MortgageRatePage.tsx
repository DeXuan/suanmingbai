import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcMortgageRate } from '../lib/calculators';
import { MORTGAGE_RATE_POLICY } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { MORTGAGE_RATE_COLUMNS } from '../lib/compareColumns';
import type { MortgageRateInput } from '../types';
import styles from './CalcPage.module.css';

export default function MortgageRatePage(): ReactNode {
  const [remainingPrincipal, setRemainingPrincipal] = useState(() =>
    readSharedValue('remainingPrincipal', 1000000),
  );
  const [remainingMonths, setRemainingMonths] = useState(() =>
    readSharedValue('remainingMonths', 300),
  );
  const [oldRate, setOldRate] = useState(() => readSharedValue('oldRate', 4.4));
  const [lpr, setLpr] = useState(() => readSharedValue('lpr', MORTGAGE_RATE_POLICY.lpr5y));
  const [points, setPoints] = useState(() => readSharedValue('points', -30));
  const { snapshots, save, remove, clear } = useCalcHistory('mortgage-rate');

  const input: MortgageRateInput = { remainingPrincipal, remainingMonths, oldRate, lpr, points };
  const outcome = useMemo(
    () => calcMortgageRate(input),
    [remainingPrincipal, remainingMonths, oldRate, lpr, points],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="房贷利率转换计算"
        desc="把存量房贷利率换算为「5 年期以上 LPR + 基点」，按剩余本金与剩余期数重算等额本息月供，对比转换前后月供与剩余总利息差异。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <NumberField
            label="剩余本金"
            value={remainingPrincipal}
            onChange={setRemainingPrincipal}
            suffix="元"
            step={10000}
          />
          <NumberField
            label="剩余期数"
            value={remainingMonths}
            onChange={setRemainingMonths}
            suffix="期"
            step={12}
          />
          <NumberField
            label="原执行利率"
            value={oldRate}
            onChange={setOldRate}
            suffix="%"
            step={0.05}
            max={24}
          />
          <NumberField
            label="5 年期以上 LPR"
            value={lpr}
            onChange={setLpr}
            suffix="%"
            step={0.05}
            max={24}
            hint="每月 20 日公布，核对最新值"
          />
          <NumberField
            label="加点"
            value={points}
            onChange={setPoints}
            suffix="基点"
            step={5}
            min={-1000}
            hint="1 基点 = 0.01%，可为负"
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
        calculatorKey="mortgage-rate"
        title="利率转换方案对比"
        columns={MORTGAGE_RATE_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}