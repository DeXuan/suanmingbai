import { useMemo, useState, type ReactNode } from 'react';
import { PageHeader } from '../components/PageHeader';
import {
  CALCULATOR_LABELS,
  POLICY_REGISTRY_UPDATED_AT,
  POLICY_REGISTRY_VERSION,
  getCityParamEntries,
  getPolicyParamEntries,
  type ParamEntry,
} from '../data/registry';
import { CITIES } from '../data/cities';
import styles from './SourcesPage.module.css';

type TabKey = 'policy' | 'city';

interface Group {
  key: string;
  title: string;
  entries: ParamEntry[];
}

/** 参数与来源：全国政策 / 城市参数两个 tab，按计算器或城市分组 */
export default function SourcesPage(): ReactNode {
  const [tab, setTab] = useState<TabKey>('policy');
  const [keyword, setKeyword] = useState('');

  const policyEntries = getPolicyParamEntries();
  const cityEntries = getCityParamEntries();

  const groups = useMemo(() => {
    const entries = tab === 'policy' ? policyEntries : cityEntries;
    const query = keyword.trim().toLowerCase();
    const map = new Map<string, Group>();
    for (const item of entries) {
      const title =
        tab === 'policy'
          ? (CALCULATOR_LABELS[item.calculator] ?? item.calculator)
          : (CITIES[item.calculator]?.name ?? item.calculator);
      const haystack = `${title} ${item.label} ${item.value} ${item.source} ${item.note ?? ''}`.toLowerCase();
      if (query && !haystack.includes(query)) continue;
      const group = map.get(item.calculator) ?? { key: item.calculator, title, entries: [] };
      group.entries.push(item);
      map.set(item.calculator, group);
    }
    return [...map.values()];
  }, [tab, keyword, policyEntries, cityEntries]);

  const total = tab === 'policy' ? policyEntries.length : cityEntries.length;
  const matchCount = groups.reduce((sum, group) => sum + group.entries.length, 0);

  return (
    <div className={styles.wrap}>
      <PageHeader
        title="参数与来源"
        desc="把全国政策参数与 10 城城市参数逐项登记：每个计算器用了什么值、值出自哪里，一目了然。"
      />

      <section className={styles.meta} aria-label="参数库版本">
        <span>
          参数库版本 <strong>{POLICY_REGISTRY_VERSION}</strong>
        </span>
        <span>
          更新日期 <strong>{POLICY_REGISTRY_UPDATED_AT}</strong>
        </span>
        <span>
          当前分类 <strong>{total}</strong> 条
        </span>
      </section>

      <div className={styles.toolbar}>
        <div className={styles.tabs} role="tablist" aria-label="参数分类">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'policy'}
            className={tab === 'policy' ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => setTab('policy')}
          >
            全国政策
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'city'}
            className={tab === 'city' ? `${styles.tab} ${styles.tabActive}` : styles.tab}
            onClick={() => setTab('city')}
          >
            城市参数
          </button>
        </div>

        <label className={styles.filter}>
          <span className={styles.filterLabel}>筛选参数</span>
          <input
            type="search"
            value={keyword}
            placeholder="输入关键词，如 公积金 / 起付线 / 上海"
            onChange={(e) => setKeyword(e.target.value)}
          />
        </label>
      </div>

      {keyword.trim() ? (
        <p className={styles.count} role="status">
          匹配到 {matchCount} 条参数
        </p>
      ) : null}

      {groups.length === 0 ? (
        <p className={styles.empty}>没有匹配的参数</p>
      ) : (
        <div className={styles.groups}>
          {groups.map((group) => (
            <section key={group.key} className={`card ${styles.group}`} aria-labelledby={`param-group-${group.key}`}>
              <header className={styles.groupHead}>
                <h2 id={`param-group-${group.key}`}>{group.title}</h2>
                <span className={styles.groupCount}>{group.entries.length} 条</span>
              </header>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">参数</th>
                    <th scope="col">值</th>
                    <th scope="col">来源</th>
                  </tr>
                </thead>
                <tbody>
                  {group.entries.map((item, index) => (
                    <tr key={`${item.calculator}-${item.label}-${index}`}>
                      <th scope="row">
                        <span className={styles.paramLabel}>{item.label}</span>
                        {item.note ? <small className={styles.note}>{item.note}</small> : null}
                      </th>
                      <td className={styles.value}>{item.value}</td>
                      <td className={styles.source}>{item.source}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
