import ModalCloseButton from './ModalCloseButton';
import ModalSheet from './ModalSheet';
import { describeCrawlJob } from '../utils/syncJobs';

export default function CrawlReplaceDialog({
  activeJobs = [],
  nextLabel,
  names = {},
  onConfirm,
  onClose,
  busy = false,
}) {
  const current = activeJobs.map((job) => describeCrawlJob(job, names)).join(' و ');

  return (
    <ModalSheet onClose={busy ? undefined : onClose}>
      <div className="admin-modal">
        <div className="admin-modal-head">
          <h3>کراول در حال اجراست</h3>
          <ModalCloseButton onClick={onClose} disabled={busy} />
        </div>
        <p>
          الان {current || 'یک کراول'} در حال اجراست. با تأیید، کراول فعلی متوقف
          می‌شود و {nextLabel} شروع می‌شود.
        </p>
        <div className="admin-modal-actions">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={busy}>
            انصراف
          </button>
          <button type="button" className="btn-accent" onClick={onConfirm} disabled={busy}>
            {busy ? 'در حال تغییر…' : 'توقف و شروع کراول جدید'}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
