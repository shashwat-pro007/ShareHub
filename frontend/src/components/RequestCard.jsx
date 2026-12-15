import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, UserRound } from 'lucide-react';
import { formatDateRange } from '../utils/format';
import { ACTIVE_STATUSES } from '../constants';
import ItemImage from './ItemImage';
import StatusBadge from './StatusBadge';
import ProgressTracker from './ProgressTracker';
import Button from './Button';

export default function RequestCard({
  request,
  perspective = 'outgoing',
  busy = false,
  busyAction = null,
  onAction,
}) {
  const { permissions } = request;
  const isActive = ACTIVE_STATUSES.includes(request.display_status);
  const otherPerson =
    perspective === 'outgoing'
      ? { label: 'Owner', name: request.owner.name }
      : { label: 'Requested by', name: request.borrower.name };

  const actionButtons = [];
  if (perspective === 'incoming') {
    if (permissions.can_approve) {
      actionButtons.push({
        action: 'approve',
        label: 'Approve',
        variant: 'primary',
      });
    }
    if (permissions.can_reject) {
      actionButtons.push({
        action: 'reject',
        label: 'Reject',
        variant: 'dangerOutline',
      });
    }
    if (permissions.can_handover) {
      actionButtons.push({
        action: 'handover',
        label: 'Mark Handed Over',
        variant: 'primary',
      });
    }
    if (permissions.can_return) {
      actionButtons.push({
        action: 'return',
        label: 'Mark Returned',
        variant: 'primary',
      });
    }
  } else if (permissions.can_cancel) {
    actionButtons.push({
      action: 'cancel',
      label: 'Cancel request',
      variant: 'dangerOutline',
    });
  }

  return (
    <article className="rounded-3xl border border-line bg-white p-4 transition-shadow hover:shadow-card sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Link
          to={`/items/${request.item.id}`}
          aria-label={`View ${request.item.title}`}
          className="relative block h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-panel sm:h-24 sm:w-28"
        >
          <ItemImage
            item={{
              title: request.item.title,
              category: request.item.category,
              image_url: request.item.image_url,
            }}
            iconSize={30}
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                to={`/items/${request.item.id}`}
                className="text-base font-bold leading-snug text-ink transition hover:text-primary hover:underline"
              >
                {request.item.title}
              </Link>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays size={13} aria-hidden="true" />
                  {formatDateRange(request.start_date, request.end_date)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <UserRound size={13} aria-hidden="true" />
                  {otherPerson.label}:{' '}
                  <span className="font-medium text-body">{otherPerson.name}</span>
                </span>
                {request.item.community && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} aria-hidden="true" />
                      {request.item.community}
                    </span>
                  </>
                )}
              </div>
            </div>
            <StatusBadge status={request.display_status} />
          </div>

          <div className="mt-4 rounded-2xl bg-[#FAFAFA] px-3 py-3 sm:px-4">
            <ProgressTracker status={request.display_status} />
          </div>

          {request.is_overdue && (
            <p className="mt-3 rounded-2xl bg-red-50 px-3.5 py-2.5 text-[13px] font-medium leading-relaxed text-danger">
              This loan is overdue. Return the item, or the owner can mark it as
              returned once they have it back.
            </p>
          )}

          {!isActive && request.display_status === 'REJECTED' && (
            <p className="mt-3 text-[13px] text-muted">
              The owner rejected this request.
            </p>
          )}
          {!isActive && request.display_status === 'CANCELLED' && (
            <p className="mt-3 text-[13px] text-muted">
              This request was cancelled by the borrower.
            </p>
          )}

          {actionButtons.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {actionButtons.map(({ action, label, variant }) => (
                <Button
                  key={action}
                  size="sm"
                  variant={variant}
                  disabled={busy && busyAction !== action}
                  loading={busyAction === action}
                  onClick={() => onAction(request, action)}
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
