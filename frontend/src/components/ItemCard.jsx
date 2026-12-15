import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import ItemImage from './ItemImage';
import { isNewItem, timeAgo } from '../utils/format';

export default function ItemCard({ item }) {
  const recent = isNewItem(item.created_at) && item.is_active;
  const availabilityClass = !item.is_active
    ? 'text-muted'
    : item.availability.is_available
      ? 'text-primary'
      : 'text-body';

  return (
    <article className="group h-full">
      <Link
        to={`/items/${item.id}`}
        className="flex h-full flex-col overflow-hidden rounded-card bg-white shadow-card transition-all duration-200 hover:-translate-y-1 hover:shadow-cardHover focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-panel">
          <ItemImage
            item={item}
            iconSize={42}
            imageClassName="transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {recent && (
            <span className="absolute left-3 top-3 rounded-full bg-success px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm">
              New
            </span>
          )}
          {!item.is_active && (
            <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-muted shadow-sm">
              Not listed
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <p className={`text-base font-bold leading-snug ${availabilityClass}`}>
            {item.availability.status_label}
          </p>
          <h3
            className="mt-1 truncate text-[15px] font-medium text-ink"
            title={item.title}
          >
            {item.title}
          </h3>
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
    </article>
  );
}
