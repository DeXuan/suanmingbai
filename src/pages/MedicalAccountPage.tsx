import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcMedicalAccount } from '../lib/calculators';
import { MEDICAL_ACCOUNT_POLICY } from '../data/policies';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { MEDICAL_ACCOUNT_COLUMNS } from '../lib/compareColumns';
import type { MedicalAccountInput, MedicalAccountStatus } from '../types';
import styles from './CalcPage.module.css';

const STATUS_VALUES: MedicalAccountStatus[] = ['active', 'retired'];

export default function MedicalAccountPage(): ReactNode {
  const policy = MEDICAL_ACCOUNT_POLICY;
  const [status, setStatus] = useState<MedicalAccountStatus>(() =>
    readSharedValue<MedicalAccountStatus>('status', 'active', STATUS_VALUES),
  );
  const [contributionBase, setContributionBase] = useState(() =>
    readSharedValue('contributionBase', 10000),
  );
  const [unitRate, setUnitRate] = useState(() =>
    readSharedValue('unitRate', policy.defaultUnitRate),
  );
  const [retireMonthly, setRetireMonthly] = useState(() =>
    readSharedValue('retireMonthly', policy.defaultRetireMonthly),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('medical-account');

  const input: MedicalAccountInput = {
    status,
    contributionBase,
    unitRate,
    retireMonthly,
  };
  const outcome = useMemo(
    () => calcMedicalAccount(input),
    [status, contributionBase, unitRate, retireMonthly],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="医保个人账户测算"
        desc="在职人员按缴费基数 2% 的个人缴费全额划入，单位缴费自 2021 年门诊共济改革后多数城市不再划入；退休人员按当地定额划入。输出每月划入额与年度累计，账户可用于配偶、父母、子女的家庭共济。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <Field label="参保状态">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as MedicalAccountStatus)}
            >
              <option value="active">在职</option>
              <option value="retired">退休</option>
            </select>
          </Field>

          {status === 'active' ? (
            <>
              <NumberField
                label="月缴费基数"
                value={contributionBase}
                onChange={setContributionBase}
                suffix="元"
                step={1000}
                hint="一般为本人上年度月平均工资"
              />
              <NumberField
                label="单位划入比例"
                value={unitRate}
                onChange={setUnitRate}
                suffix="%"
                step={0.5}
                hint="门诊共济改革后多数城市为 0"
              />
            </>
          ) : (
            <NumberField
              label="退休人员每月定额划入"
              value={retireMonthly}
              onChange={setRetireMonthly}
              suffix="元/月"
              step={10}
              hint="参考值，以当地医保部门公布为准"
            />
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
        calculatorKey="medical-account"
        title="个人账户划入方案对比"
        columns={MEDICAL_ACCOUNT_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}