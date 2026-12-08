import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcLongTermCare } from '../lib/calculators';
import { LONG_TERM_CARE_POLICY } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { LONG_TERM_CARE_COLUMNS } from '../lib/compareColumns';
import type { LongTermCareInput, LtcDisabilityLevel, LtcServiceType, LtcInsuranceType } from '../types';
import styles from './CalcPage.module.css';

const LEVELS: Array<{ value: LtcDisabilityLevel; label: string }> = [
  { value: 0, label: '0 级（能力完好）' },
  { value: 1, label: '1 级（轻度失能）' },
  { value: 2, label: '2 级（中度失能）' },
  { value: 3, label: '3 级（重度失能）' },
  { value: 4, label: '4 级（极重度失能）' },
  { value: 5, label: '5 级（完全失能）' },
];

const SERVICES: Array<{ value: LtcServiceType; label: string }> = [
  { value: 'institution', label: '机构护理' },
  { value: 'home', label: '居家护理' },
  { value: 'community', label: '社区护理' },
];

const INSURANCE: Array<{ value: LtcInsuranceType; label: string }> = [
  { value: 'employee', label: '职工医保' },
  { value: 'resident', label: '居民医保' },
];

const DISABILITY_VALUES = LEVELS.map((item) => item.value);
const SERVICE_VALUES = SERVICES.map((item) => item.value);
const INSURANCE_VALUES = INSURANCE.map((item) => item.value);

export default function LongTermCarePage(): ReactNode {
  const [disabilityLevel, setDisabilityLevel] = useState<LtcDisabilityLevel>(() =>
    readSharedValue<LtcDisabilityLevel>('disabilityLevel', 4, DISABILITY_VALUES),
  );
  const [serviceType, setServiceType] = useState<LtcServiceType>(() =>
    readSharedValue<LtcServiceType>('serviceType', 'institution', SERVICE_VALUES),
  );
  const [perCapitaIncome, setPerCapitaIncome] = useState(() =>
    readSharedValue('perCapitaIncome', 60000),
  );
  const [insuranceType, setInsuranceType] = useState<LtcInsuranceType>(() =>
    readSharedValue<LtcInsuranceType>('insuranceType', 'employee', INSURANCE_VALUES),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('long-term-care');

  const input: LongTermCareInput = {
    disabilityLevel,
    serviceType,
    perCapitaIncome,
    insuranceType,
  };
  const outcome = useMemo(
    () => calcLongTermCare(input),
    [disabilityLevel, serviceType, perCapitaIncome, insuranceType],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="长护险待遇计算"
        desc={`起步阶段仅保障重度失能（${LONG_TERM_CARE_POLICY.minimumLevel} 级及以上）：年度支付上限为当地上年度居民人均可支配收入的 50%，月报销额按上限 ÷ 12 × 参保类型比例计算。`}
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <Field label="失能等级">
            <select
              value={disabilityLevel}
              onChange={(e) => setDisabilityLevel(Number(e.target.value) as LtcDisabilityLevel)}
            >
              {LEVELS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="服务类型">
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as LtcServiceType)}
            >
              {SERVICES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="参保类型">
            <select
              value={insuranceType}
              onChange={(e) => setInsuranceType(e.target.value as LtcInsuranceType)}
            >
              {INSURANCE.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>

          <NumberField
            label="当地上年度居民人均可支配收入"
            value={perCapitaIncome}
            onChange={setPerCapitaIncome}
            suffix="元/年"
            step={1000}
            hint="统计公报口径"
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
        calculatorKey="long-term-care"
        title="长护险待遇方案对比"
        columns={LONG_TERM_CARE_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}