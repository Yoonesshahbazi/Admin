import { useId, useState } from 'react';
import Select from './Select';

/** Normalize Persian/Arabic digits to ASCII. */
export function toAsciiDigits(value = '') {
  return String(value)
    .replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728))
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1584));
}

export function validatePhone(value) {
  const digits = toAsciiDigits(value).replace(/\D/g, '');
  if (!digits) return '';
  if (!/^09\d{9}$/.test(digits)) return 'شماره تلفن وارد شده صحیح نیست.';
  return '';
}

export function validatePassword(value, { min = 6 } = {}) {
  if (!value) return '';
  if (value.length < min) {
    const faMin = String(min).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
    return `رمز عبور باید حداقل ${faMin} کاراکتر باشد.`;
  }
  return '';
}

export function validatePasswordMatch(value, other) {
  if (!value) return '';
  if (value !== other) return 'تأیید رمز عبور با رمز یکسان نیست.';
  return '';
}

export function validateRequired(value, message = 'این فیلد الزامی است.') {
  if (!String(value || '').trim()) return message;
  return '';
}

/**
 * Derive visual state matching the design system:
 * empty | filling | filled | success | error
 */
export function deriveFieldStatus({
  value,
  focused,
  error,
  success,
  status,
}) {
  if (status) return status;
  if (focused) return 'filling';
  if (error) return 'error';
  if (!String(value ?? '').length) return 'empty';
  if (success) return 'success';
  return 'filled';
}

/**
 * Unified form control — pill input / rounded textarea / select
 * with empty, filling, filled, success, and error states.
 */
export default function Field({
  label,
  value,
  onChange,
  onBlur,
  onFocus,
  error: errorProp = '',
  success: successProp,
  validate,
  status: statusProp,
  as = 'input',
  type = 'text',
  className = '',
  hint,
  children,
  id: idProp,
  ...rest
}) {
  const autoId = useId();
  const id = idProp || autoId;
  const [focused, setFocused] = useState(false);
  const [touched, setTouched] = useState(false);

  const validationError =
    touched && typeof validate === 'function' ? validate(value) || '' : '';
  const error = errorProp || validationError;
  const success =
    successProp ??
    Boolean(
      touched &&
        !error &&
        String(value ?? '').length &&
        typeof validate === 'function' &&
        !validate(value)
    );

  const status = deriveFieldStatus({
    value,
    focused,
    error,
    success,
    status: statusProp,
  });

  const controlProps = {
    id,
    className: 'cm-field__control',
    value,
    onChange,
    onFocus: (e) => {
      setFocused(true);
      onFocus?.(e);
    },
    onBlur: (e) => {
      setFocused(false);
      setTouched(true);
      onBlur?.(e);
    },
    'aria-invalid': status === 'error' || undefined,
    'aria-describedby': error ? `${id}-error` : hint ? `${id}-hint` : undefined,
    ...rest,
  };

  let control;
  if (as === 'select') {
    const { className: _ignored, ...selectProps } = controlProps;
    control = (
      <Select {...selectProps} placeholder={rest.placeholder || 'انتخاب کنید'}>
        {children}
      </Select>
    );
  } else if (as === 'textarea') {
    control = <textarea {...controlProps} />;
  } else {
    control = <input type={type} {...controlProps} />;
  }

  const wrapClass = `cm-field cm-field--${status} cm-field--${as} ${className}`.trim();
  const body = (
    <>
      {label ? <span className="cm-field__label">{label}</span> : null}
      {control}
      {error ? (
        <span className="cm-field__error" id={`${id}-error`} role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="cm-field__hint" id={`${id}-hint`}>
          {hint}
        </span>
      ) : null}
    </>
  );

  // Avoid <label> around custom Select — option clicks would re-toggle the trigger.
  if (as === 'select') {
    return <div className={wrapClass}>{body}</div>;
  }

  return (
    <label className={wrapClass} htmlFor={id}>
      {body}
    </label>
  );
}
