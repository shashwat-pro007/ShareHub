import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Info,
  MapPin,
  PackageSearch,
  Pencil,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage, getFieldErrors } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getCategoryMeta } from '../categoryMeta';
import usePageTitle from '../hooks/usePageTitle';
import { formatDate, formatDateRange, formatMonthYear } from '../utils/format';
import ItemImage from '../components/ItemImage';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import Modal from '../components/Modal';
import BookingCalendar from '../components/BookingCalendar';
import { DetailSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';

function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && aEnd >= bStart;
}

export default function ItemDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, refreshPendingIncoming } = useAuth();

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [dateError, setDateError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  usePageTitle(item?.title || (loading ? 'Item' : 'Item not found'));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    api
      .get(`/items/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setItem(data);
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setItem(null);
        setLoadError({
          status: error.response?.status || 0,
          code: error.response?.data?.error?.code || '',
          message: getErrorMessage(error),
        });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  const isOwner = Boolean(user && item && item.owner_id === user.id);

  async function handleDelete() {
    if (deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/items/${item.id}`);
      toast.success('Item deleted');
      setDeleteOpen(false);
      refreshPendingIncoming();
      navigate('/my-items');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  async function handleRequest() {
    if (submitting) return;
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
      return;
    }

    setDateError('');
    setFormError('');

    if (!startDate || !endDate) {
      setDateError('Choose both a start date and a return date.');
      return;
    }
    if (endDate <= startDate) {
      setDateError('The return date must be after the start date.');
      return;
    }
    const conflict = (item.booked_ranges || []).some((range) =>
      rangesOverlap(
        startDate,
        endDate,
        String(range.start_date).slice(0, 10),
        String(range.end_date).slice(0, 10),
      ),
    );
    if (conflict) {
      setDateError('These dates overlap an existing booking. Choose other dates.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/requests', {
        item_id: item.id,
        start_date: startDate,
        end_date: endDate,
      });
      toast.success('Request sent. The owner will review it.');
      refreshPendingIncoming();
      navigate('/requests');
    } catch (error) {
      const status = error.response?.status;
      if (status === 401) {
        // The API client clears the session and redirects to Login.
        setSubmitting(false);
        return;
      }
      const code = error.response?.data?.error?.code;
      const message = getErrorMessage(error);
      toast.error(message);

      if (status === 422) {
        const fields = getFieldErrors(error);
        setDateError(
          fields.start_date || fields.end_date || fields.item_id || message,
        );
      } else if (code === 'BOOKING_OVERLAP' || code === 'DUPLICATE_REQUEST') {
        setDateError(message);
      } else {
        setFormError(message);
      }

      if (
        code === 'BOOKING_OVERLAP' ||
        code === 'OVERDUE_ITEMS' ||
        status === 404 ||
        status === 409
      ) {
        setReloadKey((key) => key + 1);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="container-page pb-4 pt-6 sm:pt-8">
        <DetailSkeleton />
      </div>
    );
  }

  if (loadError) {
    const missing =
      loadError.status === 404 ||
      loadError.code === 'INVALID_ID' ||
      loadError.status === 400;
    if (missing) {
      return (
        <div className="container-page py-10">
          <div className="rounded-panel border border-dashed border-line bg-[#FAFAFA]">
            <EmptyState
              icon={PackageSearch}
              title="Item not found"
              description="This item does not exist, or the owner has removed the listing."
              action={
                <Link to="/browse" className="inline-flex">
                  <span className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-white transition hover:bg-primary-dark">
                    Back to Browse
                  </span>
                </Link>
              }
            />
          </div>
        </div>
      );
    }
    return (
      <div className="container-page py-10">
        <ErrorState
          title="Could not load this item"
          message={loadError.message}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  if (!item) return null;

  const categoryMeta = getCategoryMeta(item.category);
  const CategoryIcon = categoryMeta.icon;
  const availabilityColor = !item.is_active
    ? { bg: '#F3F4F6', text: '#6B7280', dot: '#6B7280' }
    : item.availability.is_available
      ? { bg: '#E6F4F1', text: '#0B5D5A', dot: '#16A34A' }
      : { bg: '#FFF7ED', text: '#B45309', dot: '#F59E0B' };
  const bookedRanges = item.booked_ranges || [];

  return (
    <div className="container-page pb-4 pt-6 sm:pt-8">
      <Link
        to="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-primary"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Browse
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,1fr)] lg:items-start">
        {/* Left column */}
        <div className="min-w-0">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-line bg-panel">
            <ItemImage item={item} iconSize={88} />
            {!item.is_active && (
              <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-muted shadow-sm">
                Not listed
              </span>
            )}
          </div>

          <h1 className="mt-6 text-[28px] font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[34px]">
            {item.title}
          </h1>

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold"
              style={{ backgroundColor: categoryMeta.bg, color: categoryMeta.fg }}
            >
              <CategoryIcon size={14} aria-hidden="true" />
              {item.category}
            </span>
            <span className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium text-body">
              Condition: {item.condition}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium text-body">
              <MapPin size={14} className="text-primary" aria-hidden="true" />
              {item.community}
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold"
              style={{ backgroundColor: availabilityColor.bg, color: availabilityColor.text }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: availabilityColor.dot }}
                aria-hidden="true"
              />
              {item.availability.status_label}
            </span>
          </div>

          <section className="mt-7" aria-labelledby="description-heading">
            <h2 id="description-heading" className="text-base font-bold text-ink">
              Description
            </h2>
            <p className="mt-2 whitespace-pre-line text-[15px] leading-7 text-body/85">
              {item.description}
            </p>
          </section>

          <section className="card-panel mt-7 p-4 sm:p-5" aria-label="Item owner">
            <div className="flex items-center gap-4">
              <Avatar name={item.owner.name} size="lg" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="truncate text-base font-bold text-ink">
                    {item.owner.name}
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                    <BadgeCheck size={12} aria-hidden="true" />
                    Community member
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                  <MapPin size={13} aria-hidden="true" />
                  {item.owner.community}
                  <span aria-hidden="true">·</span>
                  Member since {formatMonthYear(item.owner.member_since)}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Right column */}
        <aside className="lg:sticky lg:top-24">
          <div className="rounded-3xl border border-line bg-white p-6 shadow-soft">
            {isOwner ? (
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-muted">
                  Owner controls
                </p>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-ink">
                  This is your item
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {item.is_active
                    ? 'You control who borrows it. Review incoming requests to approve or reject them.'
                    : 'This item is not listed in Browse. Edit it and switch availability on to relist it.'}
                </p>

                <div
                  className="mt-4 flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold"
                  style={{ backgroundColor: availabilityColor.bg, color: availabilityColor.text }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: availabilityColor.dot }}
                    aria-hidden="true"
                  />
                  {item.is_active
                    ? item.availability.status_label
                    : 'Not listed'}
                </div>

                <div className="mt-5 space-y-3">
                  <Link
                    to={`/items/${item.id}/edit`}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-white transition hover:bg-primary-dark"
                  >
                    <Pencil size={17} aria-hidden="true" />
                    Edit item
                  </Link>
                  <Link
                    to="/incoming"
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-white px-6 text-[15px] font-semibold text-body transition hover:border-primary hover:text-primary"
                  >
                    View incoming requests
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(true)}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-danger/40 bg-white px-6 text-[15px] font-semibold text-danger transition hover:bg-red-50"
                  >
                    <Trash2 size={17} aria-hidden="true" />
                    Delete item
                  </button>
                </div>
                <p className="mt-4 text-center text-xs leading-relaxed text-muted">
                  Items with a pending, approved, or borrowed request cannot be
                  deleted.
                </p>
              </div>
            ) : (
              <div>
                <h2 className="text-xl font-bold tracking-tight text-ink">
                  Request to borrow
                </h2>
                <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-panel px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-muted">Availability</p>
                    <p
                      className="mt-0.5 text-sm font-bold"
                      style={{ color: availabilityColor.text }}
                    >
                      {item.availability.status_label}
                    </p>
                  </div>
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-full"
                    style={{ backgroundColor: availabilityColor.bg, color: availabilityColor.dot }}
                    aria-hidden="true"
                  >
                    <CalendarDays size={19} />
                  </span>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-ink">Choose your dates</h3>
                    <span className="text-xs text-muted">Free to borrow</span>
                  </div>

                  <BookingCalendar
                    bookedRanges={bookedRanges}
                    startDate={startDate}
                    endDate={endDate}
                    onChange={({ startDate: nextStart, endDate: nextEnd }) => {
                      setStartDate(nextStart);
                      setEndDate(nextEnd);
                      setDateError('');
                      setFormError('');
                    }}
                    disabled={submitting}
                  />

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-panel px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        Start date
                      </p>
                      <p
                        className={`mt-0.5 text-sm font-bold ${
                          startDate ? 'text-ink' : 'text-muted/70'
                        }`}
                      >
                        {startDate ? formatDate(startDate, { withYear: true }) : 'Select date'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-panel px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                        Return date
                      </p>
                      <p
                        className={`mt-0.5 text-sm font-bold ${
                          endDate ? 'text-ink' : 'text-muted/70'
                        }`}
                      >
                        {endDate ? formatDate(endDate, { withYear: true }) : 'Select date'}
                      </p>
                    </div>
                  </div>

                  {dateError && (
                    <p
                      role="alert"
                      className="mt-2.5 flex items-start gap-1.5 text-[13px] font-medium text-danger"
                    >
                      <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{dateError}</span>
                    </p>
                  )}

                  {!dateError && bookedRanges.length > 0 && (
                    <p className="mt-2.5 text-xs leading-relaxed text-muted">
                      Already booked:{' '}
                      {bookedRanges
                        .map((range) =>
                          formatDateRange(range.start_date, range.end_date),
                        )
                        .join(' · ')}
                    </p>
                  )}
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="mt-4 flex items-start gap-2 rounded-2xl border border-danger/20 bg-red-50 px-4 py-3 text-sm font-medium text-danger"
                  >
                    <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                <Button
                  size="lg"
                  className="mt-5 w-full"
                  loading={submitting}
                  onClick={handleRequest}
                >
                  {user ? 'Request to Borrow' : 'Log in to Request'}
                </Button>

                <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-muted">
                  <Info size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
                  {user
                    ? 'The owner must approve your request. You can cancel it while it is pending or approved.'
                    : 'You will be asked to log in first. The owner must then approve your request.'}
                </p>

                {user && (
                  <div className="mt-3 rounded-2xl bg-primary-soft/70 px-3.5 py-2.5 text-xs leading-relaxed text-primary">
                    <CheckCircle2
                      size={13}
                      className="mr-1 inline -mt-0.5"
                      aria-hidden="true"
                    />
                    Dates you pick are held only after the owner approves.
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>

      <Modal
        open={deleteOpen}
        title="Delete this item?"
        description="This removes the listing from Browse and from My Items. You cannot delete an item that has a pending, approved, or borrowed request."
        confirmLabel="Delete item"
        cancelLabel="Keep item"
        variant="danger"
        loading={deleting}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
