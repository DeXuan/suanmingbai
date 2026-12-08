import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcMortgagePrepay } from '../lib/calculators';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { MORTGAGE_PREPAY_COLUMNS } from '../lib/compareColumns';
import type { MortgagePrepayInput, PrepayStrategy } from '../types';
import styles from './CalcPage.module.css';

const STRATEGIES: Array<{ value: PrepayStrategy; label: string }> = [
  { value: 'shorten-term', label: '缩期（月供不变，缩短期限）' },
  { value: 'reduce-payment', label: '减月供（期限不变，降低月供）' },
];

const STRATEGY_VALUES = STRATEGIES.map((item) => item.value);

export default function MortgagePrepayPage(): ReactNode {
  const [remainingPrincipal, setRemainingPrincipal] = useState(() =>
    readSharedValue('remainingPrincipal', 1000000),
  );
  const [remainingMonths, setRemainingMonths] = useState(() =>
    readSharedValue('remainingMonths', 300),
  );
  const [annualRate, setAnnualRate] = useState(() => readSharedValue('annualRate', 3.6));
  const [prepayAmount, setPrepayAmount] = useState(() => readSharedValue('prepayAmount', 200000));
  const [strategy, setStrategy] = useState<PrepayStrategy>(() =>
    readSharedValue<PrepayStrategy>('strategy', 'shorten-term', STRATEGY_VALUES),
  );
  const [penaltyRate, setPenaltyRate] = useState(() => readSharedValue('penaltyRate', 0));
  const { snapshots, save, remove, clear } = useCalcHistory('mortgage-prepay');

  const input: MortgagePrepayInput = {
    remainingPrincipal,
    remainingMonths,
    annualRate,
    prepayAmount,
    strategy,
    penaltyRate,
  };
  const outcome = useMemo(
    () => calcMortgagePrepay(input),
    [remainingPrincipal, remainingMonths, annualRate, prepayAmount, strategy, penaltyRate],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="房贷提前还款计算"
        desc="以等额本息剩余贷款为基准，分别测算「月供不变、缩短期限」与「期限不变、降低月供」两种提前还款方案的利息节省与新月供/新期数，可填写违约金比例计算净节省。"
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
            label="贷款年利率"
            value={annualRate}
            onChange={setAnnualRate}
            suffix="%"
            step={0.05}
            max={24}
          />
          <NumberField
            label="提前还款金额"
            value={prepayAmount}
            onChange={setPrepayAmount}
            suffix="元"
            step={10000}
            hint="超过剩余本金时按本金封顶"
          />
          <Field label="优先方案">
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as PrepayStrategy)}
            >
              {STRATEGIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <NumberField
            label="提前还款违约金比例"
            value={penaltyRate}
            onChange={setPenaltyRate}
            suffix="%"
            step={0.5}
            max={100}
            hint="按提前还款金额的比例，常见 2%–5%；公积金贷款多数不收，商贷以合同为准"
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
        calculatorKey="mortgage-prepay"
        title="提前还款方案对比"
        columns={MORTGAGE_PREPAY_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}