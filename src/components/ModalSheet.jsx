import { useEffect, useState } from 'react';

/**
 * Mobile-friendly bottom sheet shell.
 * Uses double-rAF + CSS transition (smoother than mount keyframes).
 */
export default function ModalSheet({ onClose, children, className = '' }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setOpen(true));
    });
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div
      className={`admin-modal-backdrop${open ? ' is-open' : ''}${className ? ` ${className}` : ''}`}
      role="presentation"
      onClick={onClose}
    >
      <div
        className={`admin-sheet${open ? ' is-open' : ''}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
