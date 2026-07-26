import SolarIcon from './SolarIcon';
import { toPersianDigits } from '../utils/digits';

/**
 * Pill segmented control (active = orange + dark text).
 * items: { id, label, icon?, count? }
 */
export default function SegmentedTabs({
  items = [],
  value,
  onChange,
  ariaLabel = 'بخش‌ها',
  className = '',
}) {
  return (
    <div
      className={`segmented-tabs ${className}`.trim()}
      role="tablist"
      aria-label={ariaLabel}
    >
      {items.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={active ? 'segmented-tab active' : 'segmented-tab'}
            onClick={() => onChange?.(item.id)}
          >
            {item.icon ? (
              <SolarIcon name={item.icon} active={active} size={18} />
            ) : null}
            <span>{item.label}</span>
            {item.count != null ? (
              <span className="segmented-tab-count">
                {toPersianDigits(item.count)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
