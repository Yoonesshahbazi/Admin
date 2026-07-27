import SolarIcon from './SolarIcon';

/** Icon-only close control for modal / bottom-sheet headers. */
export default function ModalCloseButton({ onClick, disabled = false, className = '' }) {
  return (
    <button
      type="button"
      className={`admin-modal-close${className ? ` ${className}` : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label="بستن"
    >
      <SolarIcon name="close" size={22} />
    </button>
  );
}
