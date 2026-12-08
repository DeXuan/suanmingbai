import { useEffect, useRef, useState, type ReactNode } from 'react';
import { encodeShareState } from '../lib/share';
import { copyToClipboard } from '../lib/export';
import styles from './ShareButton.module.css';

interface Props {
  /** 当前计算器的完整输入状态 */
  input: object;
}

/** 复制分享链接：把当前输入编码到 `?s=` 并写入剪贴板 */
export function ShareButton({ input }: Props): ReactNode {
  const [status, setStatus] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async (): Promise<void> => {
    const token = encodeShareState(input as Record<string, unknown>);
    const url = `${window.location.origin}${window.location.pathname}?s=${token}`;
    const ok = await copyToClipboard(url);
    if (ok) {
      setStatus('已复制');
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setStatus(''), 2000);
    } else {
      window.prompt('复制分享链接', url);
    }
  };

  return (
    <span className={styles.wrap}>
      <button
        type="button"
        className="btn"
        onClick={() => void handleClick()}
        title="链接包含你当前输入的数值，请仅在可信范围内分享"
      >
        复制分享链接
      </button>
      {status ? (
        <span className={styles.status} role="status">
          {status}
        </span>
      ) : null}
    </span>
  );
}
