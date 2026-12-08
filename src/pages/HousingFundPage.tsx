import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcHousingFund } from '../lib/calculators';
import { COMMERCIAL_RATE, HOUSING_FUND_RATE } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { HOUSING_FUND_COLUMNS } from '../lib/compareColumns';
import type { HousingFundInput, RepaymentMethod } from '../types';
import styles from './CalcPage.module.css';

const METHOD_VALUES: RepaymentMethod[] = ['equal-payment', 'equal-principal'];

export default function HousingFundPage(): ReactNode {
  const [loanAmount, setLoanAmount] = useState(() => readSharedValue('loanAmount', 1000000));
  const [years, setYears] = useState(() => readSharedValue('years', 30));
  const [fundRate, setFundRate] = useState(() => readSharedValue('fundRate', HOUSING_FUND_RATE));
  const [commercialRate, setCommercialRate] = useState(() =>
    readSharedValue('commercialRate', COMMERCIAL_RATE),
  );
  const [method, setMethod] = useState<RepaymentMethod>(() =>
    readSharedValue<RepaymentMethod>('method', 'equal-payment', METHOD_VALUES),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('housing-fund');

  const input: HousingFundInput = { loanAmount, years, fundRate, commercialRate, method };
  const outcome = useMemo(
    () => calcHousingFund(input),
    [loanAmount, years, fundRate, commercialRate, method],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="公积金贷款计算"
        desc="对比公积金贷款与商业贷款的总利息差。支持等额本息与等额本金两种还款方式，利率可自行调整。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <NumberField
            label="贷款金额"
            value={loanAmount}
            onChange={setLoanAmount}
            suffix="元"
            step={10000}
          />
          <NumberField
            label="贷款年限"
            value={years}
            onChange={setYears}
            suffix="年"
            min={1}
            max={40}
          />
          <NumberField
            label="公积金贷款年利率"
            value={fundRate}
            onChange={setFundRate}
            suffix="%"
            step={0.05}
            hint="参考 2.6%"
          />
          <NumberField
            label="商业贷款年利率"
            value={commercialRate}
            onChange={setCommercialRate}
            suffix="%"
            step={0.05}
            hint="参考 3.05%"
          />
          <Field label="还款方式">
            <select value={method} onChange={(e) => setMethod(e.target.value as RepaymentMethod)}>
              <option value="equal-payment">等额本息（每月相同）</option>
              <option value="equal-principal">等额本金（逐月递减）</option>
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
        calculatorKey="housing-fund"
        title="公积金贷款方案对比"
        columns={HOUSING_FUND_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}
