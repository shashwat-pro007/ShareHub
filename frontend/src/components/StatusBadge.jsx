import { STATUS_META } from '../constants';

export default function StatusBadge({ status, className = '' }) {
  const meta = STATUS_META[status] || STATUS_META.PENDING;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${className}`}
      style={{ backgroundColor: meta.bg, color: meta.text }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.dot }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}
