import { useState, type ReactNode } from 'react';
import type { CalcSnapshot } from '../types';
import type { CompareColumn } from '../lib/compareColumns';
import { copyToClipboard, downloadCsv } from '../lib/export';
import { formatMoney, formatNumber } from '../lib/format';
import { formatTimestamp, parseMoney } from '../lib/snapshot';
import styles from './ComparePanel.module.css';

interface Props {
  calculatorKey: string;
  /** 面板标题，如「公积金贷款方案对比」 */
  title: string;
  columns: CompareColumn[];
  snapshots: CalcSnapshot[];
  onRemove: (id: string) => void;
  onClear: () => void;
}

/** 数值列的差异：取方案间的最大值 − 最小值 */
interface DiffInfo {
  text: string;
  changed: boolean;
}

function diffValue(column: CompareColumn, snapshots: CalcSnapshot[]): number | null {
  if (!column.diff || snapshots.length < 2) return null;
  const texts = snapshots.map((snapshot) => column.value(snapshot));
  // 只对含数字的单元格计算差异，占位符「—」不参与
  const values = texts.filter((text) => /\d/.test(text)).map((text) => parseMoney(text));
  if (values.length < 2) return null;
  return Math.max(...values) - Math.min(...values);
}

function formatDiff(diff: number, column: CompareColumn): string {
  if (diff === 0) return '一致';
  if (column.diff === 'money') return `差 ${formatMoney(diff)}`;
  if (column.diff === 'percent') return `差 ${formatNumber(diff, 2)} 个百分点`;
  const digits = Number.isInteger(diff) ? 0 : 2;
  return `差 ${formatNumber(diff, digits)}${column.unit ?? ''}`;
}

function calcDiff(column: CompareColumn, snapshots: CalcSnapshot[]): DiffInfo {
  const diff = diffValue(column, snapshots);
  if (diff === null) return { text: '—', changed: false };
  return { text: formatDiff(diff, column), changed: diff !== 0 };
}

function buildSummary(title: string, columns: CompareColumn[], snapshots: CalcSnapshot[]): string {
  const lines: string[] = [`算明白 · ${title}`, ''];
  snapshots.forEach((snapshot, index) => {
    lines.push(`【${snapshot.label}】${formatTimestamp(snapshot.createdAt)}`);
    lines.push(`${snapshot.outcome.primaryLabel}：${snapshot.outcome.primaryValue}`);
    for (const column of columns) {
      lines.push(`  ${column.label}：${column.value(snapshot)}`);
    }
    if (index < snapshots.length - 1) lines.push('');
  });
  const changed = columns
    .map((column) => ({ column, diff: calcDiff(column, snapshots) }))
    .filter((item) => item.diff.changed);
  if (changed.length > 0) {
    lines.push('', '差异：');
    for (const item of changed) lines.push(`  ${item.column.label}：${item.diff.text}`);
  }
  return lines.join('\n');
}

/** 方案对比面板：表格并排展示多个方案，自动计算数值列差异 */
export function ComparePanel({
  calculatorKey,
  title,
  columns,
  snapshots,
  onRemove,
  onClear,
}: Props): ReactNode {
  const [status, setStatus] = useState('');

  if (snapshots.length === 0) return null;

  const handleExport = (): void => {
    const header = [
      '指标',
      ...snapshots.map((s) => `${s.label}（${formatTimestamp(s.createdAt)}）`),
      '差异',
    ];
    const rows = columns.map((column) => [
      column.label,
      ...snapshots.map((snapshot) => column.value(snapshot)),
      calcDiff(column, snapshots).text,
    ]);
    downloadCsv(`suanmingbai-${calculatorKey}-compare.csv`, [header, ...rows]);
    setStatus('CSV 已导出');
  };

  const handleCopy = async (): Promise<void> => {
    const ok = await copyToClipboard(buildSummary(title, columns, snapshots));
    setStatus(ok ? '摘要已复制' : '复制失败，请检查浏览器权限');
  };

  return (
    <section className={styles.wrap} aria-label="方案对比">
      <header className={styles.head}>
        <div>
          <h2>{title}</h2>
          <p>已保存 {snapshots.length} / 5 个方案 · 数值列自动计算最大差异</p>
        </div>
        <div className={styles.actions}>
          <button type="button" className="btn" onClick={handleExport}>
            导出 CSV
          </button>
          <button type="button" className="btn" onClick={() => void handleCopy()}>
            复制摘要
          </button>
          <button type="button" className={styles.dangerBtn} onClick={onClear}>
            清空
          </button>
        </div>
      </header>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">指标</th>
              {snapshots.map((snapshot) => (
                <th key={snapshot.id} scope="col">
                  <span className={styles.snapLabel}>{snapshot.label}</span>
                  <small className={styles.snapTime}>{formatTimestamp(snapshot.createdAt)}</small>
                  <button
                    type="button"
                    className={styles.removeBtn}
                    onClick={() => onRemove(snapshot.id)}
                    aria-label={`删除${snapshot.label}`}
                    title={`删除${snapshot.label}`}
                  >
                    ×
                  </button>
                </th>
              ))}
              <th scope="col">差异</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((column) => {
              const diff = calcDiff(column, snapshots);
              return (
                <tr key={column.label}>
                  <th scope="row">{column.label}</th>
                  {snapshots.map((snapshot) => (
                    <td key={snapshot.id}>{column.value(snapshot)}</td>
                  ))}
                  <td className={diff.changed ? styles.diff : styles.muted}>{diff.text}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {status ? (
        <p className={styles.status} role="status">
          {status}
        </p>
      ) : null}
    </section>
  );
}
