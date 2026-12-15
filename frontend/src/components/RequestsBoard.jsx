import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Inbox, PackageOpen } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { ACTIVE_STATUSES, PAST_STATUSES } from '../constants';
import { useAuth } from '../context/AuthContext';
import RequestCard from './RequestCard';
import { RequestListSkeleton } from './Skeleton';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import Modal from './Modal';
import { buttonStyles } from './Button';

const ACTION_MESSAGES = {
  approve: 'Request approved',
  reject: 'Request rejected',
  handover: 'Item marked as handed over',
  return: 'Item marked as returned',
  cancel: 'Request cancelled',
};

const MODE_CONFIG = {
  outgoing: {
    title: 'My Requests',
    subtitle:
      'Track the items you asked to borrow, from request to return. You can cancel while a request is pending or approved.',
    endpoint: '/me/requests',
    emptyActiveTitle: 'No active requests',
    emptyActiveDescription:
      'You have no pending, approved, or borrowed requests. Find something to borrow in Browse.',
    emptyActiveAction: (
      <Link to="/browse" className={buttonStyles('primary', 'md')}>
        Browse items
      </Link>
    ),
    emptyPastTitle: 'No past requests yet',
    emptyPastDescription:
      'Returned, rejected, and cancelled requests will appear here.',
  },
  incoming: {
    title: 'Incoming Requests',
    subtitle:
      'Review requests for your items. Approve or reject pending ones, then mark them as handed over and returned.',
    endpoint: '/me/incoming',
    emptyActiveTitle: 'No active incoming requests',
    emptyActiveDescription:
      'When someone asks to borrow one of your items, you can approve or reject it here.',
    emptyActiveAction: (
      <Link to="/my-items" className={buttonStyles('outline', 'md')}>
        View my items
      </Link>
    ),
    emptyPastTitle: 'No past incoming requests yet',
    emptyPastDescription:
      'Returned, rejected, and cancelled requests for your items will appear here.',
  },
};

function emptyCounts() {
  return {
    pending: 0,
    approved: 0,
    borrowed: 0,
    returned: 0,
    overdue: 0,
    rejected: 0,
    cancelled: 0,
  };
}

export default function RequestsBoard({ mode = 'outgoing' }) {
  const config = MODE_CONFIG[mode] || MODE_CONFIG.outgoing;
  const { refreshPendingIncoming } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [activeTab, setActiveTab] = useState('active');
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    setActiveTab('active');
    setConfirm(null);
  }, [mode]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(config.endpoint)
      .then(({ data: response }) => {
        if (!active) return;
        setData(response);
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active) return;
        setData(null);
        setError(getErrorMessage(requestError));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [config.endpoint, reloadKey]);

  const counts = data?.counts || emptyCounts();
  const activeCount = counts.pending + counts.approved + counts.borrowed + counts.overdue;
  const pastCount = counts.returned + counts.rejected + counts.cancelled;

  const visibleRequests = useMemo(() => {
    if (!data) return [];
    const allowed = activeTab === 'active' ? ACTIVE_STATUSES : PAST_STATUSES;
    return data.requests.filter((request) => allowed.includes(request.display_status));
  }, [data, activeTab]);

  async function refreshSilently() {
    try {
      const { data: response } = await api.get(config.endpoint);
      setData(response);
    } catch {
      // Keep the current list. The next user action will refresh it again.
    }
  }

  async function executeAction(request, action) {
    if (busy) return;
    setBusy({ id: request.id, action });
    try {
      await api.patch(`/requests/${request.id}/${action}`);
      toast.success(ACTION_MESSAGES[action] || 'Request updated');
      setConfirm(null);
      await refreshSilently();
      refreshPendingIncoming();
    } catch (actionError) {
      const status = actionError.response?.status;
      if (status === 401) return;
      const message = getErrorMessage(actionError);
      toast.error(message);
      if ([403, 404, 409].includes(status)) {
        setConfirm(null);
        if ([404, 409].includes(status)) await refreshSilently();
      }
    } finally {
      setBusy(null);
    }
  }

  function handleAction(request, action) {
    if (busy) return;
    if (action === 'reject') {
      setConfirm({
        type: 'reject',
        request,
        title: 'Reject this request?',
        description: `${request.borrower.name} will see this request as rejected. They can send a new request for other dates.`,
        confirmLabel: 'Reject request',
      });
      return;
    }
    if (action === 'cancel') {
      setConfirm({
        type: 'cancel',
        request,
        title: 'Cancel this request?',
        description: `Your request for "${request.item.title}" will be cancelled. You can send a new request later if the dates are still free.`,
        confirmLabel: 'Cancel request',
      });
      return;
    }
    executeAction(request, action);
  }

  function switchTab(tab) {
    setActiveTab(tab);
  }

  const tabs = [
    { key: 'active', label: 'Active', count: activeCount },
    { key: 'past', label: 'Past', count: pastCount },
  ];

  return (
    <div className="container-page pb-4 pt-6 sm:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
            {config.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">
            {config.subtitle}
          </p>
        </div>
        <div
          className="inline-flex rounded-full border border-line bg-panel p-1"
          role="group"
          aria-label="Filter requests by time"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={selected}
                onClick={() => switchTab(tab.key)}
                className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-semibold transition ${
                  selected
                    ? 'bg-white text-primary shadow-sm'
                    : 'text-muted hover:text-body'
                }`}
              >
                {tab.label}
                <span
                  className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                    selected
                      ? 'bg-primary-soft text-primary'
                      : 'bg-white text-muted'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-6">
        {loading && <RequestListSkeleton count={3} />}

        {!loading && error && (
          <ErrorState
            title="Could not load requests"
            message={error}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        )}

        {!loading && !error && data && visibleRequests.length === 0 && (
          <div className="rounded-panel border border-dashed border-line bg-[#FAFAFA]">
            <EmptyState
              icon={activeTab === 'active' ? Inbox : PackageOpen}
              title={
                activeTab === 'active'
                  ? config.emptyActiveTitle
                  : config.emptyPastTitle
              }
              description={
                activeTab === 'active'
                  ? config.emptyActiveDescription
                  : config.emptyPastDescription
              }
              action={activeTab === 'active' ? config.emptyActiveAction : null}
            />
          </div>
        )}

        {!loading && !error && data && visibleRequests.length > 0 && (
          <div className="space-y-4 animate-fadeIn">
            {visibleRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                perspective={mode}
                busy={Boolean(busy)}
                busyAction={busy?.id === request.id ? busy.action : null}
                onAction={handleAction}
              />
            ))}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(confirm)}
        title={confirm?.title || ''}
        description={confirm?.description || ''}
        confirmLabel={confirm?.confirmLabel || 'Confirm'}
        cancelLabel={confirm?.type === 'cancel' ? 'Keep request' : 'Keep it'}
        variant="danger"
        loading={Boolean(busy && confirm)}
        onClose={() => {
          if (!busy) setConfirm(null);
        }}
        onConfirm={() => {
          if (confirm && !busy) executeAction(confirm.request, confirm.type);
        }}
      />
    </div>
  );
}
