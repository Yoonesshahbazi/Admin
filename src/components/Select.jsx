import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import ArrowLeft from '../assets/icons/alt-arrow-left-linear.svg?react';

function optionsFromChildren(children) {
  const list = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === 'option' || 'value' in (child.props || {})) {
      list.push({
        value: child.props.value,
        label: child.props.children,
        disabled: Boolean(child.props.disabled),
      });
    }
  });
  return list;
}

/**
 * Custom RTL select: pill when closed; overlays + accordion when open
 * so neighboring toolbar fields do not shift.
 */
export default function Select({
  value,
  onChange,
  options: optionsProp,
  children,
  placeholder = 'انتخاب کنید',
  disabled = false,
  className = '',
  id: idProp,
  name,
  required = false,
  'aria-label': ariaLabel,
}) {
  const autoId = useId();
  const id = idProp || autoId;
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);

  const options = useMemo(() => {
    if (Array.isArray(optionsProp) && optionsProp.length) return optionsProp;
    return optionsFromChildren(children);
  }, [optionsProp, children]);

  const selected = options.find((o) => String(o.value) === String(value));
  const display =
    selected?.label ??
    (value === '' || value == null ? placeholder : String(value));

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const pick = (next) => {
    if (disabled) return;
    onChange?.({ target: { value: next, name } });
    setOpen(false);
  };

  const toggle = () => {
    if (!disabled) setOpen((v) => !v);
  };

  return (
    <div
      ref={rootRef}
      className={`cm-select ${open ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${className}`.trim()}
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="text"
        tabIndex={-1}
        aria-hidden="true"
        name={name}
        value={value ?? ''}
        required={required}
        onChange={() => {}}
        className="cm-select__native"
      />

      {/* In-flow pill — reserves layout height so siblings never jump */}
      <button
        type="button"
        id={id}
        className="cm-select__trigger cm-select__trigger--slot"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={toggle}
      >
        <span className="cm-select__value">{display}</span>
        <ArrowLeft className="cm-select__chevron" aria-hidden="true" />
      </button>

      {/* Overlay panel: same visual card, accordion list */}
      <div className="cm-select__panel" aria-hidden={!open}>
        <button
          type="button"
          className="cm-select__trigger"
          tabIndex={open ? 0 : -1}
          disabled={disabled}
          aria-hidden={!open}
          onClick={toggle}
        >
          <span className="cm-select__value">{display}</span>
          <ArrowLeft className="cm-select__chevron" aria-hidden="true" />
        </button>
        <div className="cm-select__accordion">
          <div className="cm-select__accordion-inner">
            <ul className="cm-select__list" role="listbox" aria-labelledby={id}>
              {options.map((opt) => {
                const active = String(opt.value) === String(value);
                return (
                  <li key={String(opt.value)}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      disabled={opt.disabled || !open}
                      tabIndex={open ? 0 : -1}
                      className={`cm-select__option ${active ? 'is-active' : ''}`}
                      onClick={() => pick(opt.value)}
                    >
                      {opt.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
