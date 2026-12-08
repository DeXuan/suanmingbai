import type { ReactNode } from 'react';
import styles from './CalcResult.module.css';
import type { CalcOutcome } from '../types';

interface Props {
  outcome: CalcOutcome;
}

/** 两位补零 */
function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** 导出文件名：suanmingbai-result-YYYYMMDD-HHmm.json */
// eslint-disable-next-line react-refresh/only-export-components -- 文件名工具单独导出便于单测
export function buildResultFileName(date: Date): string {
  const ymd = `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
  const hm = `${pad2(date.getHours())}${pad2(date.getMinutes())}`;
  return `suanmingbai-result-${ymd}-${hm}.json`;
}

/** 计算结果面板：主结果 + 明细行 + 口径说明 */
export function CalcResult({ outcome }: Props): ReactNode {
  const handleExport = (): void => {
    const payload = {
      exportedAt: new Date().toISOString(),
      primaryLabel: outcome.primaryLabel,
      primaryValue: outcome.primaryValue,
      lines: outcome.lines,
      notes: outcome.notes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildResultFileName(new Date());
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <section className={styles.wrap} aria-live="polite">
      <div className={styles.actions}>
        <button
          type="button"
          className="btn"
          onClick={() => window.print()}
          aria-label="打印结果"
        >
          打印结果
        </button>
        <button type="button" className="btn" onClick={handleExport} aria-label="导出结果">
          导出结果
        </button>
      </div>

      <div className={styles.primary}>
        <span className={styles.primaryLabel}>{outcome.primaryLabel}</span>
        <strong className={styles.primaryValue}>{outcome.primaryValue}</strong>
      </div>

      {outcome.lines.length > 0 && (
        <dl className={styles.lines}>
          {outcome.lines.map((line) => (
            <div
              key={`${line.label}-${line.value}`}
              className={line.highlight ? `${styles.row} ${styles.highlight}` : styles.row}
            >
              <dt>
                {line.label}
                {line.hint ? <small className={styles.hint}>{line.hint}</small> : null}
              </dt>
              <dd>{line.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {outcome.notes.length > 0 && (
        <div className={styles.notes}>
          <h3>口径说明</h3>
          <ul>
            {outcome.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
