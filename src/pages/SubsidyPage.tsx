import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcSubsidy } from '../lib/calculators';
import { SUBSIDY_RULES } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { SUBSIDY_COLUMNS } from '../lib/compareColumns';
import type { SubsidyCategory, SubsidyInput } from '../types';
import styles from './CalcPage.module.css';

const CATEGORY_VALUES = Object.keys(SUBSIDY_RULES) as SubsidyCategory[];

export default function SubsidyPage(): ReactNode {
  const [category, setCategory] = useState<SubsidyCategory>(() =>
    readSharedValue<SubsidyCategory>('category', 'phone', CATEGORY_VALUES),
  );
  const [price, setPrice] = useState(() => readSharedValue('price', 5000));
  const [firstLevelEnergy, setFirstLevelEnergy] = useState(() =>
    readSharedValue('firstLevelEnergy', true),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('subsidy');

  const rule = SUBSIDY_RULES[category];
  const input: SubsidyInput = { category, price, firstLevelEnergy };
  const outcome = useMemo(() => calcSubsidy(input), [category, price, firstLevelEnergy]);

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="国补到手价计算"
        desc="家电 6 类（冰箱/洗衣机/电视/空调/电脑/热水器）按售价 15% 补贴、单件上限 1500 元，要求一级能效；数码 4 类按 15% 补贴、单件上限 500 元，单价不超 6000 元。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <Field label="商品品类">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SubsidyCategory)}
            >
              {Object.entries(SUBSIDY_RULES).map(([key, r]) => (
                <option key={key} value={key}>
                  {r.label}
                  {r.requireFirstLevel ? '（家电）' : '（数码）'}
                </option>
              ))}
            </select>
          </Field>

          <NumberField label="商品售价" value={price} onChange={setPrice} suffix="元" step={100} />

          {rule?.requireFirstLevel && (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={firstLevelEnergy}
                onChange={(e) => setFirstLevelEnergy(e.target.checked)}
              />
              <span>一级能效 / 水效</span>
            </label>
          )}
        </section>

        <section className={styles.result} aria-label="计算结果">
          <SavePlanBar count={snapshots.length} onSave={() => save(input, outcome)}>
            <ShareButton input={input} />
          </SavePlanBar>
          <CalcResult outcome={outcome} />
        </section>
      </div>

      <ComparePanel
        calculatorKey="subsidy"
        title="国补方案对比"
        columns={SUBSIDY_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}
