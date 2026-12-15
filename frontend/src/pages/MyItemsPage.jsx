import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ChevronRight,
  Inbox,
  MapPin,
  PackageOpen,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import { isNewItem, pluralize, timeAgo } from '../utils/format';
import ItemImage from '../components/ItemImage';
import { ItemGridSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Modal from '../components/Modal';
import { buttonStyles } from '../components/Button';

function MyItemCard({ item, onDelete }) {
  const pending = item.pending_request_count || 0;
  const inactive = !item.is_active;
  const availabilityClass = inactive
    ? 'text-muted'
    : item.availability.is_available
      ? 'text-primary'
      : 'text-body';

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-card bg-white shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-cardHover">
      <Link to={`/items/${item.id}`} className="group flex flex-1 flex-col">
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-panel">
          <ItemImage
            item={item}
            iconSize={42}
            imageClassName="transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {inactive ? (
            <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-muted shadow-sm">
              Not listed
            </span>
          ) : pending > 0 ? (
            <span className="absolute left-3 top-3 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-bold text-[#92400E] shadow-sm">
              {pluralize(pending, 'pending request')}
            </span>
          ) : isNewItem(item.created_at) ? (
            <span className="absolute left-3 top-3 rounded-full bg-success px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
              New
            </span>
          ) : null}
        </div>
        <div className="flex flex-1 flex-col p-4 pb-3">
          <p className={`text-base font-bold leading-snug ${availabilityClass}`}>
            {inactive ? 'Not listed' : item.availability.status_label}
          </p>
          <h2
            className="mt-1 truncate text-[15px] font-medium text-ink"
            title={item.title}
          >
            {item.title}
          </h2>
          <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[12px] text-muted">
            <span className="flex min-w-0 items-center gap-1">
              <MapPin size={13} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{item.community}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap">
              {timeAgo(item.created_at)}
            </span>
          </div>
        </div>
      </Link>

      <div className="border-t border-line px-4 py-3">
        {pending > 0 && (
          <Link
            to="/incoming"
            className="mb-3 flex items-center justify-between rounded-full bg-[#FEF3C7] px-3.5 py-2 text-xs font-semibold text-[#92400E] transition hover:bg-[#FDE68A]"
          >
            <span className="inline-flex items-center gap-1.5">
              <Inbox size={13} aria-hidden="true" />
              {pluralize(pending, 'pending request')}
            </span>
            <ChevronRight size={14} aria-hidden="true" />
          </Link>
        )}
        <div className="flex items-center gap-2">
          <Link
            to={`/items/${item.id}/edit`}
            className={buttonStyles('outline', 'sm', 'flex-1')}
          >
            <Pencil size={14} aria-hidden="true" />
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onDelete(item)}
            className={buttonStyles('dangerOutline', 'sm', 'flex-1')}
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

export default function MyItemsPage() {
  usePageTitle('My Items');
  const { refreshPendingIncoming } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get('/me/items')
      .then(({ data }) => {
        if (!active) return;
        setItems(data.items || []);
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(getErrorMessage(requestError));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/items/${deleteTarget.id}`);
      toast.success('Item deleted');
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      refreshPendingIncoming();
    } catch (deleteError) {
      const status = deleteError.response?.status;
      if (status === 401) return;
      toast.error(getErrorMessage(deleteError));
      if (status === 404) {
        setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
        setDeleteTarget(null);
      } else if (status === 409) {
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="container-page pb-4 pt-6 sm:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
            My Items
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
            Manage what you lend. Unlisted items stay here but are hidden from
            Browse; edit an item to relist it.
          </p>
        </div>
        <Link to="/items/new" className={buttonStyles('primary', 'md')}>
          <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
          Lend an item
        </Link>
      </div>

      <div className="mt-6">
        {loading && <ItemGridSkeleton count={6} />}

        {!loading && error && (
          <ErrorState
            title="Could not load your items"
            message={error}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        )}

        {!loading && !error && items.length === 0 && (
          <div className="rounded-panel border border-dashed border-line bg-[#FAFAFA]">
            <EmptyState
              icon={PackageOpen}
              title="No items yet"
              description="Add your first item and start lending to your community."
              action={
                <Link to="/items/new" className={buttonStyles('primary', 'md')}>
                  <Plus size={16} aria-hidden="true" />
                  Add your first item
                </Link>
              }
            />
          </div>
        )}

        {!loading && !error && items.length > 0 && (
          <div className="grid animate-fadeIn grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <MyItemCard
                key={item.id}
                item={item}
                onDelete={(target) => setDeleteTarget(target)}
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        title="Delete this item?"
        description={
          deleteTarget
            ? `"${deleteTarget.title}" will be removed from Browse and from My Items. Items with a pending, approved, or borrowed request cannot be deleted.`
            : ''
        }
        confirmLabel="Delete item"
        cancelLabel="Keep item"
        variant="danger"
        loading={deleting}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
