import { Link } from 'react-router-dom';
import SolarIcon from './SolarIcon';

/**
 * Visual empty state for admin lists and table cells.
 * variant: "panel" (default) | "inline" | "table"
 */
export default function EmptyState({
  icon = 'games',
  title,
  description,
  actionLabel,
  actionTo,
  onAction,
  actionClassName = 'btn-accent',
  variant = 'panel',
  className = '',
}) {
  const action =
    actionLabel && actionTo ? (
      <Link to={actionTo} className={actionClassName}>
        {actionLabel}
      </Link>
    ) : actionLabel && onAction ? (
      <button type="button" className={actionClassName} onClick={onAction}>
        {actionLabel}
      </button>
    ) : null;

  return (
    <div
      className={`cm-empty cm-empty--${variant}${className ? ` ${className}` : ''}`}
      role="status"
    >
      <div className="cm-empty__icon" aria-hidden="true">
        <SolarIcon name={icon} size={variant === 'table' ? 24 : 30} />
      </div>
      {title ? <p className="cm-empty__title">{title}</p> : null}
      {description ? <p className="cm-empty__desc">{description}</p> : null}
      {action ? <div className="cm-empty__action">{action}</div> : null}
    </div>
  );
}
