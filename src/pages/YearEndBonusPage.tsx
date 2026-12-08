import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcYearEndBonus } from '../lib/calculators';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { YEAR_END_BONUS_COLUMNS } from '../lib/compareColumns';
import type { YearEndBonusInput } from '../types';
import styles from './CalcPage.module.css';

export default function YearEndBonusPage(): ReactNode {
  const [bonus, setBonus] = useState(() => readSharedValue('bonus', 120000));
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
  const { snapshots, save, remove, clear } = useCalcHistory('year-end-bonus');

  const input: YearEndBonusInput = {
    bonus,
    annualIncome,
    socialInsurance,
    specialDeductions,
    otherDeductions,
  };
  const outcome = useMemo(
    () => calcYearEndBonus(input),
    [bonus, annualIncome, socialInsurance, specialDeductions, otherDeductions],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="年终奖计税计算"
        desc="对比「单独计税」与「并入综合所得」两种方案：单独计税按年终奖 ÷ 12 查月度税率表，并入方案将年终奖与全年工资合并后按年度税率表计算。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <NumberField
            label="全年一次性奖金"
            value={bonus}
            onChange={setBonus}
            suffix="元"
            step={1000}
          />
          <NumberField
            label="全年综合所得收入"
            value={annualIncome}
            onChange={setAnnualIncome}
            suffix="元"
            step={1000}
            hint="不含年终奖"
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
        </section>

        <section className={styles.result} aria-label="计算结果">
          <SavePlanBar count={snapshots.length} onSave={() => save(input, outcome)}>
            <ShareButton input={input} />
          </SavePlanBar>
          <CalcResult outcome={outcome} />
        </section>
      </div>

      <ComparePanel
        calculatorKey="year-end-bonus"
        title="年终奖计税方案对比"
        columns={YEAR_END_BONUS_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}