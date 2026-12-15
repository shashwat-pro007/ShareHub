import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import { api } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';
import ItemForm from '../components/ItemForm';

export default function AddItemPage() {
  usePageTitle('Lend an item');
  const navigate = useNavigate();

  async function handleCreate(formData) {
    const { data } = await api.post('/items', formData);
    toast.success('Item published');
    navigate(`/items/${data.id}`);
  }

  return (
    <div className="container-page py-7 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/my-items"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition hover:text-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to My Items
        </Link>
        <div className="mt-4 mb-6">
          <h1 className="text-[28px] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
            Lend an item
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted">
            Add a photo and a few details. Your listing goes live right away, and
            you decide who borrows it.
          </p>
        </div>

        <ItemForm
          mode="create"
          submitLabel="Publish item"
          loadingLabel="Publishing..."
          onSubmit={handleCreate}
          onCancel={() => navigate('/my-items')}
        />
      </div>
    </div>
  );
}
