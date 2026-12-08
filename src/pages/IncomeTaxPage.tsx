import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcIncomeTax } from '../lib/calculators';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { INCOME_TAX_COLUMNS } from '../lib/compareColumns';
import type { IncomeTaxInput } from '../types';
import styles from './CalcPage.module.css';

export default function IncomeTaxPage(): ReactNode {
  const [annualIncome, setAnnualIncome] = useState(() => readSharedValue('annualIncome', 200000));
  const [socialInsurance, setSocialInsurance] = useState(() =>
    readSharedValue('socialInsurance', 24000),
  );
  const [specialDeductions, setSpecialDeductions] = useState(() =>
    readSharedValue('specialDeductions', 24000),
  );
  const [otherDeductions, setOtherDeductions] = useState(() =>
    readSharedValue('otherDeductions', 0),
  );
  const [prepaidTax, setPrepaidTax] = useState(() => readSharedValue('prepaidTax', 8000));
  const { snapshots, save, remove, clear } = useCalcHistory('income-tax');

  const input: IncomeTaxInput = {
    annualIncome,
    socialInsurance,
    specialDeductions,
    otherDeductions,
    prepaidTax,
  };
  const outcome = useMemo(
    () => calcIncomeTax(input),
    [annualIncome, socialInsurance, specialDeductions, otherDeductions, prepaidTax],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="个税汇算计算"
        desc="按居民个人综合所得七级超额累进税率计算年度应纳税额，与已预缴税额比较得出应退或应补金额。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <NumberField
            label="年度综合所得收入"
            value={annualIncome}
            onChange={setAnnualIncome}
            suffix="元"
            step={1000}
          />
          <NumberField
            label="三险一金（个人缴纳）"
            value={socialInsurance}
            onChange={setSocialInsurance}
            suffix="元/年"
            step={1000}
          />
          <NumberField
            label="专项附加扣除合计"
            value={specialDeductions}
            onChange={setSpecialDeductions}
            suffix="元/年"
            step={1000}
            hint="子女教育、房贷利息、赡养老人等"
          />
          <NumberField
            label="其他扣除"
            value={otherDeductions}
            onChange={setOtherDeductions}
            suffix="元/年"
            step={1000}
            hint="个人养老金等"
          />
          <NumberField
            label="已预缴税额"
            value={prepaidTax}
            onChange={setPrepaidTax}
            suffix="元"
            step={100}
            hint="可在个税 App 查到"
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
        calculatorKey="income-tax"
        title="个税汇算方案对比"
        columns={INCOME_TAX_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}
