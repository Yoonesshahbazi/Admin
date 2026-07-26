import { useId, useState } from 'react';
import SolarIcon from './SolarIcon';

/**
 * Collapsible help for process / instructional copy.
 * Keeps the main UI clean; details live behind an info control.
 */
export default function MoreInfo({
  children,
  label = 'توضیحات بیشتر',
  defaultOpen = false,
  className = '',
}) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = useId();
  if (!children) return null;

  return (
    <div className={`cm-more-info${className ? ` ${className}` : ''}`}>
      <button
        type="button"
        className="cm-more-info__toggle"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
      >
        <SolarIcon name="info" size={16} />
        <span>{label}</span>
      </button>
      {open ? (
        <div className="cm-more-info__body" id={bodyId} role="region">
          {typeof children === 'string' || typeof children === 'number' ? (
            <p>{children}</p>
          ) : (
            children
          )}
        </div>
      ) : null}
    </div>
  );
}
