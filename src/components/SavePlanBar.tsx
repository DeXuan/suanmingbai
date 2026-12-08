import type { ReactNode } from 'react';
import styles from './SavePlanBar.module.css';

interface Props {
  count: number;
  max?: number;
  onSave: () => void;
  /** 附加操作按钮（如分享链接） */
  children?: ReactNode;
}

/** 计算结果上方的操作栏：保存当前方案为快照 */
export function SavePlanBar({ count, max = 5, onSave, children }: Props): ReactNode {
  const full = count >= max;
  return (
    <div className={styles.bar}>
      <div className={styles.info}>
        <strong>方案对比</strong>
        <span>
          已保存 {count}/{max} 个方案
          {full ? ' · 达到上限，删除后可继续保存' : ''}
        </span>
      </div>
      <div className={styles.actions}>
        {children}
        <button type="button" className="btn btn-primary" onClick={onSave} disabled={full}>
          {full ? '已达上限' : '保存此方案'}
        </button>
      </div>
    </div>
  );
}
