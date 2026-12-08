import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import {
  CALCULATOR_NAMES,
  clearAllHistory,
  fetchAllHistory,
  readAllHistory,
  type CalculatorKey,
} from '../hooks/useCalcHistory';
import { formatTimestamp } from '../lib/snapshot';
import styles from './HistoryPage.module.css';

const PATH_BY_KEY: Record<CalculatorKey, string> = {
  medical: '/medical',
  'housing-fund': '/housing-fund',
  'income-tax': '/income-tax',
  subsidy: '/subsidy',
  pension: '/pension',
  'year-end-bonus': '/year-end-bonus',
  'long-term-care': '/long-term-care',
  'settlement-points': '/settlement-points',
  'mortgage-prepay': '/mortgage-prepay',
  'housing-fund-withdraw': '/housing-fund-withdraw',
  'mortgage-rate': '/mortgage-rate',
  'maternity-allowance': '/maternity-allowance',
  'unemployment-benefit': '/unemployment-benefit',
  'work-injury': '/work-injury',
  'medical-account': '/medical-account',
};

/** 历史记录页：汇总服务端与本地的全部计算器方案快照 */
export default function HistoryPage(): ReactNode {
  const [groups, setGroups] = useState(() => readAllHistory());

  useEffect(() => {
    let cancelled = false;
    void fetchAllHistory().then((result) => {
      if (!cancelled) setGroups(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(() => {
    void fetchAllHistory().then(setGroups);
  }, []);

  const handleClearAll = useCallback(() => {
    clearAllHistory();
    refresh();
  }, [refresh]);

  const total = groups.reduce((sum, group) => sum + group.snapshots.length, 0);
  const filledGroups = groups.filter((group) => group.snapshots.length > 0);

  return (
    <div>
      <PageHeader
        title="历史记录"
        desc="保存在本站 PostgreSQL 的方案快照（匿名 Cookie 区分用户，本地保留会话缓存）。"
      >
        {total > 0 ? (
          <button type="button" className={styles.clearBtn} onClick={handleClearAll}>
            一键清空（{total}）
          </button>
        ) : null}
      </PageHeader>

      {total === 0 ? (
        <section className={`card ${styles.empty}`}>
          <p>还没有保存过方案。</p>
          <p className={styles.emptyHint}>
            在任意计算器里点击「保存此方案」，即可在这里汇总查看与对比。
          </p>
        </section>
      ) : (
        <div className={styles.groups}>
          {filledGroups.map((group) => (
            <section
              key={group.key}
              className={`card ${styles.group}`}
              aria-label={`${group.name}历史`}
            >
              <header className={styles.groupHead}>
                <h2>{group.name}</h2>
                <Link to={PATH_BY_KEY[group.key]}>去计算 →</Link>
              </header>
              <ul className={styles.list}>
                {group.snapshots.map((snapshot) => (
                  <li key={snapshot.id} className={styles.item}>
                    <div className={styles.itemHead}>
                      <strong>{snapshot.label}</strong>
                      <span>{formatTimestamp(snapshot.createdAt)}</span>
                    </div>
                    <p>
                      {snapshot.outcome.primaryLabel}：<b>{snapshot.outcome.primaryValue}</b>
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className={styles.footerNote}>
        共 {Object.keys(CALCULATOR_NAMES).length} 个计算器 · {total} 条快照
      </p>
    </div>
  );
}
