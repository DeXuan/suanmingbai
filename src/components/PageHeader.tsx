import type { ReactNode } from 'react';
import styles from './PageHeader.module.css';

interface Props {
  title: string;
  desc: string;
  children?: ReactNode;
}

/** 页面标题区 */
export function PageHeader({ title, desc, children }: Props): ReactNode {
  return (
    <header className={styles.head}>
      <div>
        <h1>{title}</h1>
        <p>{desc}</p>
      </div>
      {children ? <div className={styles.extra}>{children}</div> : null}
    </header>
  );
}
