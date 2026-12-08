import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcMaternityAllowance } from '../lib/calculators';
import { MATERNITY_ALLOWANCE_POLICY } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { MATERNITY_ALLOWANCE_COLUMNS } from '../lib/compareColumns';
import type { DeliveryType, MaternityAllowanceInput } from '../types';
import styles from './CalcPage.module.css';

const DELIVERY_TYPES: Array<{ value: DeliveryType; label: string }> = [
  { value: 'natural', label: '顺产' },
  {
    value: 'cesarean',
    label: `剖宫产等难产（+${MATERNITY_ALLOWANCE_POLICY.cesareanExtraDays} 天）`,
  },
];

const DELIVERY_VALUES = DELIVERY_TYPES.map((item) => item.value);

export default function MaternityAllowancePage(): ReactNode {
  const policy = MATERNITY_ALLOWANCE_POLICY;
  const [unitAverageWage, setUnitAverageWage] = useState(() =>
    readSharedValue('unitAverageWage', policy.defaultUnitAverageWage),
  );
  const [leaveDays, setLeaveDays] = useState(() =>
    readSharedValue('leaveDays', policy.defaultLeaveDays),
  );
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(() =>
    readSharedValue<DeliveryType>('deliveryType', 'natural', DELIVERY_VALUES),
  );
  const [babies, setBabies] = useState(() => readSharedValue('babies', 1));
  const [selfMonthlyWage, setSelfMonthlyWage] = useState(() =>
    readSharedValue('selfMonthlyWage', 0),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('maternity-allowance');

  const input: MaternityAllowanceInput = {
    unitAverageWage,
    leaveDays,
    deliveryType,
    babies,
    selfMonthlyWage,
  };
  const outcome = useMemo(
    () => calcMaternityAllowance(input),
    [unitAverageWage, leaveDays, deliveryType, babies, selfMonthlyWage],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="生育津贴计算"
        desc={`津贴 = 单位上年度职工月平均工资 ÷ 30 × 产假天数。默认产假 ${policy.defaultLeaveDays} 天（国家 ${policy.baseLeaveDays} 天 + 地方奖励假），剖宫产等难产另加 ${policy.cesareanExtraDays} 天，多胞胎每多 1 胎加 ${policy.multiplesExtraDaysPerBaby} 天。`}
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <NumberField
            label="单位上年度职工月平均工资"
            value={unitAverageWage}
            onChange={setUnitAverageWage}
            suffix="元"
            step={500}
          />
          <NumberField
            label="产假天数"
            value={leaveDays}
            onChange={setLeaveDays}
            suffix="天"
            step={1}
            hint="含地方奖励假，各省不同"
          />
          <Field label="分娩方式">
            <select
              value={deliveryType}
              onChange={(e) => setDeliveryType(e.target.value as DeliveryType)}
            >
              {DELIVERY_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <NumberField
            label="胎数"
            value={babies}
            onChange={setBabies}
            suffix="胎"
            step={1}
            min={1}
            max={5}
            hint="多胞胎每多 1 胎加 15 天"
          />
          <NumberField
            label="本人产假前月工资"
            value={selfMonthlyWage}
            onChange={setSelfMonthlyWage}
            suffix="元"
            step={500}
            hint="填 0 不测算差额补足"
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
        calculatorKey="maternity-allowance"
        title="生育津贴方案对比"
        columns={MATERNITY_ALLOWANCE_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}