import type { ReactNode } from 'react';
import styles from './Field.module.css';

interface FieldProps {
  label: string;
  hint?: string;
  children: ReactNode;
}

/** 表单字段包装：label + 说明 + 控件 */
export function Field({ label, hint, children }: FieldProps): ReactNode {
  return (
    <label className={styles.field}>
      <span className={styles.label}>
        {label}
        {hint ? <small className={styles.hint}>{hint}</small> : null}
      </span>
      {children}
    </label>
  );
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  hint?: string;
}

/** 数字输入框 */
export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  suffix,
  hint,
}: NumberFieldProps): ReactNode {
  return (
    <Field label={label} hint={hint}>
      <div className={styles.inputWrap}>
        <input
          type="number"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const next = e.target.value === '' ? 0 : Number(e.target.value);
            onChange(Number.isFinite(next) ? next : 0);
          }}
        />
        {suffix ? <span className={styles.suffix}>{suffix}</span> : null}
      </div>
    </Field>
  );
}
