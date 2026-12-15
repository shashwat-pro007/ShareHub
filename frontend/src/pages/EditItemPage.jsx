import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, PackageSearch } from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import usePageTitle from '../hooks/usePageTitle';
import ItemForm from '../components/ItemForm';
import PageLoader from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import SystemPage from '../components/SystemPage';
import { buttonStyles } from '../components/Button';

export default function EditItemPage() {
  usePageTitle('Edit item');
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api
      .get(`/items/${id}`)
      .then(({ data }) => {
        if (!active) return;
        setItem(data);
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active) return;
        setItem(null);
        setError({
          status: requestError.response?.status || 0,
          code: requestError.response?.data?.error?.code || '',
          message: getErrorMessage(requestError),
        });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  if (loading) {
    return <PageLoader label="Loading item" className="min-h-[60vh]" />;
  }

  if (error) {
    const missing =
      error.status === 404 || error.code === 'INVALID_ID' || error.status === 400;
    if (missing) {
      return (
        <div className="container-page py-10">
          <div className="rounded-panel border border-dashed border-line bg-[#FAFAFA]">
            <EmptyState
              icon={PackageSearch}
              title="Item not found"
              description="This item does not exist, or it has been deleted."
              action={
                <Link to="/my-items" className={buttonStyles('primary', 'md')}>
                  Back to My Items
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
          message={error.message}
          onRetry={() => setReloadKey((key) => key + 1)}
        />
      </div>
    );
  }

  if (!item) return null;

  if (!user || item.owner_id !== user.id) {
    return (
      <SystemPage
        code="403"
        title="Forbidden"
        message="You can only edit your own items. This item belongs to another community member."
        actionLabel="Back to Browse"
        actionTo="/browse"
      />
    );
  }

  async function handleUpdate(formData) {
    const { data } = await api.put(`/items/${item.id}`, formData);
    toast.success('Item updated');
    navigate(`/items/${data.id}`);
  }

  return (
    <div className="container-page py-7 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <Link
          to={`/items/${item.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to item
        </Link>
        <div className="mt-4 mb-6">
          <h1 className="text-[28px] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
            Edit item
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
            Update the details, change the photo, or turn availability off to hide
            the listing without deleting it.
          </p>
        </div>

        <ItemForm
          mode="edit"
          initialItem={item}
          submitLabel="Save changes"
          loadingLabel="Saving..."
          onSubmit={handleUpdate}
          onCancel={() => navigate(`/items/${item.id}`)}
        />
      </div>
    </div>
  );
}
