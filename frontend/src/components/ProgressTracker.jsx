import { Fragment } from 'react';
import { Check } from 'lucide-react';

const STEPS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'BORROWED', label: 'Borrowed' },
  { key: 'RETURNED', label: 'Returned' },
];

const STEP_INDEX = {
  PENDING: 0,
  APPROVED: 1,
  BORROWED: 2,
  OVERDUE: 2,
  RETURNED: 3,
};

export default function ProgressTracker({ status }) {
  const stopped = status === 'REJECTED' || status === 'CANCELLED';
  const current = stopped ? 0 : STEP_INDEX[status] ?? 0;

  function circleClass(index) {
    if (stopped) {
      if (index > 0) return 'border-line bg-white text-muted';
      if (status === 'REJECTED') return 'border-danger bg-danger text-white';
      return 'border-muted bg-muted text-white';
    }
    if (index < current) return 'border-primary bg-primary text-white';
    if (index === current) {
      if (status === 'OVERDUE') return 'border-danger bg-danger text-white';
      return 'border-primary bg-primary text-white';
    }
    return 'border-line bg-white text-muted';
  }

  function labelClass(index) {
    if (stopped) {
      if (index === 0) {
        return status === 'REJECTED' ? 'text-danger' : 'text-muted';
      }
      return 'text-muted/70';
    }
    if (index <= current) return 'text-primary';
    return 'text-muted';
  }

  return (
    <ol
      className="flex w-full items-start"
      aria-label={`Request progress: ${status.toLowerCase()}`}
    >
      {STEPS.map((step, index) => {
        const done = !stopped && index < current;
        const isCurrent = !stopped && index === current;
        const connectorActive = !stopped && index < current;
        return (
          <Fragment key={step.key}>
            <li
              className="flex min-w-[58px] flex-col items-center gap-1.5"
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-[11px] font-bold ${circleClass(index)}`}
                aria-hidden="true"
              >
                {done || (status === 'RETURNED' && isCurrent) ? (
                  <Check size={14} strokeWidth={3} />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={`text-[11px] font-semibold ${labelClass(index)}`}
              >
                {step.label}
              </span>
            </li>
            {index < STEPS.length - 1 && (
              <li
                className="mt-3.5 h-0.5 min-w-[10px] flex-1 rounded-full bg-line"
                aria-hidden="true"
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    connectorActive ? 'w-full bg-primary' : 'w-0'
                  }`}
                />
              </li>
            )}
          </Fragment>
        );
      })}
    </ol>
  );
}
