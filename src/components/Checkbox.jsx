import { useId } from 'react';

/**
 * Coremega checkbox — mint rounded square + white check when checked.
 */
export default function Checkbox({
  checked = false,
  onChange,
  label,
  children,
  id: idProp,
  disabled = false,
  required = false,
  className = '',
  name,
}) {
  const autoId = useId();
  const id = idProp || autoId;
  const text = label ?? children;

  return (
    <label
      className={`cm-checkbox${disabled ? ' is-disabled' : ''} ${className}`.trim()}
      htmlFor={id}
    >
      <input
        id={id}
        name={name}
        type="checkbox"
        className="cm-checkbox__input"
        checked={checked}
        disabled={disabled}
        required={required}
        onChange={onChange}
      />
      <span className="cm-checkbox__box" aria-hidden="true" />
      {text ? <span className="cm-checkbox__label">{text}</span> : null}
    </label>
  );
}
