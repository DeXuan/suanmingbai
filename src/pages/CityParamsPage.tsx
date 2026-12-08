import { useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import { CITIES, CITY_DATA_VERSION, type CityParams, type Confidence } from '../data/cities';
import styles from './CityParamsPage.module.css';

const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: '高可信',
  medium: '中可信',
  estimate: '估算值',
};

function formatWan(value: number | null): string {
  if (value === null) return '未核实';
  return `${Math.round(value / 10000)} 万`;
}

function formatMoney(value: number | null): string {
  if (value === null) return '未核实';
  return `¥${Math.round(value).toLocaleString('zh-CN')}`;
}

function formatRate(value: number | null): string {
  if (value === null) return '未核实';
  return `${value}%`;
}

function formatWage(value: number | null): string {
  if (value === null) return '未核实';
  return `${formatMoney(value)}/月`;
}

interface CompareRow {
  label: string;
  value: (city: CityParams) => string;
}

/** 城市对比表行定义（与卡片展示口径一致） */
const COMPARE_ROWS: CompareRow[] = [
  { label: '门诊起付线', value: (city) => formatMoney(city.params.medical.deductible) },
  { label: '三级报销', value: (city) => formatRate(city.params.medical.rates.level3) },
  { label: '公积金家庭贷款上限', value: (city) => formatWan(city.params.housingFund.maxLoan) },
  {
    label: '租房提取月限额',
    value: (city) => formatMoney(city.params.housingFund.rentWithdrawMonthlyCap),
  },
  { label: '社平工资', value: (city) => formatWage(city.params.socialAverageWage) },
  {
    label: '落户标准分',
    value: (city) => (city.params.settlement ? `${city.params.settlement.passScore} 分` : '不适用/未收录'),
  },
  { label: '可信度', value: (city) => CONFIDENCE_LABELS[city.confidence] },
];

const MAX_COMPARE = 3;

export default function CityParamsPage(): ReactNode {
  const cities = Object.values(CITIES);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareHint, setCompareHint] = useState('');
  const selectedCities = compareIds.map((id) => CITIES[id]);

  const toggleCompare = (id: string): void => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((item) => item !== id));
      setCompareHint('');
      return;
    }
    if (compareIds.length >= MAX_COMPARE) {
      setCompareHint(`最多选择 ${MAX_COMPARE} 个城市进行对比，请先取消一个已选城市`);
      return;
    }
    setCompareIds([...compareIds, id]);
    setCompareHint('');
  };

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="城市参数库"
        desc={`收录 ${cities.length} 个主要城市的医保、公积金、社平工资与落户参数（数据版本 ${CITY_DATA_VERSION}）。每个城市标注整体可信度，null 表示尚未核实，不做推测。`}
      />

      <section className={styles.compareBar} aria-label="对比模式">
        <div>
          <h2>对比模式</h2>
          <p>勾选 2–3 个城市，页面顶部自动生成关键参数对比表。</p>
        </div>
        <span className={styles.compareCount}>已选 {compareIds.length}/{MAX_COMPARE}</span>
      </section>

      {compareHint ? (
        <p className={styles.compareHint} role="alert">
          {compareHint}
        </p>
      ) : null}

      {selectedCities.length >= 2 ? (
        <section className={`card ${styles.comparePanel}`} aria-label="城市参数对比">
          <header className={styles.compareHead}>
            <h2>城市对比</h2>
            <p>{selectedCities.map((city) => city.name).join(' / ')}</p>
          </header>
          <div className={styles.tableWrap}>
            <table className={styles.compareTable}>
              <thead>
                <tr>
                  <th scope="col">指标</th>
                  {selectedCities.map((city) => (
                    <th key={city.city} scope="col">
                      {city.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((row) => (
                  <tr key={row.label}>
                    <th scope="row">{row.label}</th>
                    {selectedCities.map((city) => (
                      <td key={city.city}>{row.value(city)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className={styles.grid} aria-label="城市参数列表">
        {cities.map((city) => {
          const medical = city.params.medical;
          const fund = city.params.housingFund;
          return (
            <article key={city.city} className={`card ${styles.cityCard}`}>
              <header className={styles.cityHead}>
                <h2>{city.name}</h2>
                <div className={styles.cityMeta}>
                  <span className={`${styles.badge} ${styles[city.confidence]}`}>
                    {CONFIDENCE_LABELS[city.confidence]}
                  </span>
                  <label className={styles.compareCheck}>
                    <input
                      type="checkbox"
                      checked={compareIds.includes(city.city)}
                      onChange={() => toggleCompare(city.city)}
                      aria-label={`对比 ${city.name}`}
                    />
                    <span>对比</span>
                  </label>
                </div>
              </header>

              <dl className={styles.rows}>
                <div>
                  <dt>门诊起付线</dt>
                  <dd>{formatMoney(medical.deductible)}</dd>
                </div>
                <div>
                  <dt>三级医院报销</dt>
                  <dd>{formatRate(medical.rates.level3)}</dd>
                </div>
                <div>
                  <dt>公积金家庭贷款上限</dt>
                  <dd>{formatWan(fund.maxLoan)}</dd>
                </div>
                <div>
                  <dt>租房提取月限额</dt>
                  <dd>{formatMoney(fund.rentWithdrawMonthlyCap)}</dd>
                </div>
                <div>
                  <dt>上年度社平工资</dt>
                  <dd>{formatMoney(city.params.socialAverageWage)}/月</dd>
                </div>
                <div>
                  <dt>落户标准分</dt>
                  <dd>{city.params.settlement?.passScore ?? '不适用/未收录'}</dd>
                </div>
              </dl>

              <details className={styles.details}>
                <summary>口径说明（{city.notes.length} 条）</summary>
                <ul>
                  {city.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
                <p className={styles.sources}>来源：{city.sources.join('；')}</p>
              </details>
            </article>
          );
        })}
      </section>

      <section className={styles.notice}>
        <h2>使用说明</h2>
        <p>
          本页参数用于速查与测算参考。「未核实」字段表示暂未找到可靠公开来源，计算器不会用推测值替代；
          标注「估算值」的城市，其核心参数多为参考口径。政策会调整，实际办理请以当地官方最新公布为准。
        </p>
      </section>
    </div>
  );
}
