import SolarIcon from './SolarIcon';

const TONES = {
  success: { icon: 'check', label: 'موفق' },
  error: { icon: 'close', label: 'خطا' },
  info: { icon: 'info', label: 'اطلاع' },
  pending: { icon: 'info', label: 'در انتظار' },
};

/**
 * Status snackbar — confirmation after user/admin actions.
 */
export default function Snackbar({ message, type = 'success', onClose }) {
  const toneKey = type in TONES ? type : 'info';
  const tone = TONES[toneKey];

  return (
    <div
      className={`cm-snackbar cm-snackbar--${toneKey}`}
      role="status"
      aria-live="polite"
    >
      <span className="cm-snackbar__icon" aria-hidden="true">
        <SolarIcon name={tone.icon} active size={18} />
      </span>
      <div className="cm-snackbar__body">
        <span className="cm-snackbar__tone">{tone.label}</span>
        <span className="cm-snackbar__msg">{message}</span>
      </div>
      <button
        type="button"
        className="cm-snackbar__close"
        onClick={onClose}
        aria-label="بستن"
      >
        ×
      </button>
    </div>
  );
}
