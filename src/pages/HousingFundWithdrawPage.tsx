import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Field, NumberField } from '../components/Field';
import { CalcResult } from '../components/CalcResult';
import { ComparePanel } from '../components/ComparePanel';
import { SavePlanBar } from '../components/SavePlanBar';
import { ShareButton } from '../components/ShareButton';
import { calcHousingFundWithdraw } from '../lib/calculators';
import { useCalcHistory } from '../hooks/useCalcHistory';
import { readSharedValue } from '../hooks/useShareState';
import { HOUSING_FUND_WITHDRAW_COLUMNS } from '../lib/compareColumns';
import type {
  FundWithdrawCity,
  FundWithdrawScene,
  HousingFundWithdrawInput,
} from '../types';
import styles from './CalcPage.module.css';

const SCENES: Array<{ value: FundWithdrawScene; label: string }> = [
  { value: 'rent', label: '租房提取' },
  { value: 'purchase', label: '购房提取' },
  { value: 'mortgage', label: '还贷提取' },
];

const CITIES: Array<{ value: FundWithdrawCity; label: string }> = [
  { value: 'shanghai', label: '上海（参考 3000 元/月）' },
  { value: 'beijing', label: '北京（2000 元/月）' },
  { value: 'shenzhen', label: '深圳（月缴存额 80%）' },
  { value: 'other', label: '其他城市（自行填写）' },
];

const SCENE_VALUES = SCENES.map((item) => item.value);
const CITY_VALUES = CITIES.map((item) => item.value);

export default function HousingFundWithdrawPage(): ReactNode {
  const [scene, setScene] = useState<FundWithdrawScene>(() =>
    readSharedValue<FundWithdrawScene>('scene', 'rent', SCENE_VALUES),
  );
  const [city, setCity] = useState<FundWithdrawCity>(() =>
    readSharedValue<FundWithdrawCity>('city', 'shanghai', CITY_VALUES),
  );
  const [balance, setBalance] = useState(() => readSharedValue('balance', 50000));
  const [purchaseAmount, setPurchaseAmount] = useState(() =>
    readSharedValue('purchaseAmount', 1000000),
  );
  const [annualRepayment, setAnnualRepayment] = useState(() =>
    readSharedValue('annualRepayment', 60000),
  );
  const [monthlyContribution, setMonthlyContribution] = useState(() =>
    readSharedValue('monthlyContribution', 5000),
  );
  const [customMonthlyCap, setCustomMonthlyCap] = useState(() =>
    readSharedValue('customMonthlyCap', 2000),
  );
  const { snapshots, save, remove, clear } = useCalcHistory('housing-fund-withdraw');

  const input: HousingFundWithdrawInput = {
    scene,
    city,
    balance,
    purchaseAmount,
    annualRepayment,
    monthlyContribution,
    customMonthlyCap,
  };
  const outcome = useMemo(
    () => calcHousingFundWithdraw(input),
    [scene, city, balance, purchaseAmount, annualRepayment, monthlyContribution, customMonthlyCap],
  );

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="公积金提取额度计算"
        desc="租房按城市月度上限 × 12（上海为参考值、北京 2000、深圳按缴存额 80%、其他城市自行填写）、购房按实际购房支出、还贷按当年还款额计算，提取额度同时不超过账户余额。"
      />

      <div className={styles.layout}>
        <section className={`card ${styles.form}`} aria-label="输入参数">
          <Field label="提取场景">
            <select value={scene} onChange={(e) => setScene(e.target.value as FundWithdrawScene)}>
              {SCENES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>

          {scene === 'rent' ? (
            <Field label="租房城市">
              <select value={city} onChange={(e) => setCity(e.target.value as FundWithdrawCity)}>
                {CITIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}

          {scene === 'rent' && city === 'shenzhen' ? (
            <NumberField
              label="月缴存额"
              value={monthlyContribution}
              onChange={setMonthlyContribution}
              suffix="元/月"
              step={500}
              hint="深圳按无房职工月缴存额的 80% 提取"
            />
          ) : null}

          {scene === 'rent' && city === 'other' ? (
            <NumberField
              label="当地租房月提取上限"
              value={customMonthlyCap}
              onChange={setCustomMonthlyCap}
              suffix="元/月"
              step={100}
              hint="各地细则差异大，请按当地公积金中心公布标准填写"
            />
          ) : null}

          <NumberField
            label="公积金账户余额"
            value={balance}
            onChange={setBalance}
            suffix="元"
            step={1000}
          />

          {scene === 'purchase' ? (
            <NumberField
              label="实际购房支出"
              value={purchaseAmount}
              onChange={setPurchaseAmount}
              suffix="元"
              step={10000}
            />
          ) : null}

          {scene === 'mortgage' ? (
            <NumberField
              label="当年还款额"
              value={annualRepayment}
              onChange={setAnnualRepayment}
              suffix="元/年"
              step={1000}
            />
          ) : null}
        </section>

        <section className={styles.result} aria-label="计算结果">
          <SavePlanBar count={snapshots.length} onSave={() => save(input, outcome)}>
            <ShareButton input={input} />
          </SavePlanBar>
          <CalcResult outcome={outcome} />
        </section>
      </div>

      <ComparePanel
        calculatorKey="housing-fund-withdraw"
        title="公积金提取方案对比"
        columns={HOUSING_FUND_WITHDRAW_COLUMNS}
        snapshots={snapshots}
        onRemove={remove}
        onClear={clear}
      />
    </div>
  );
}