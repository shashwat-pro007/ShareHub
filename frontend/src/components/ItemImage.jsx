import { useEffect, useState } from 'react';
import { getCategoryMeta } from '../categoryMeta';
import { resolveImageUrl } from '../utils/format';

export default function ItemImage({
  item,
  className = '',
  iconSize = 48,
  imageClassName = '',
}) {
  const [failed, setFailed] = useState(false);
  const imageUrl = item?.image_url || null;

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  const src = failed ? null : resolveImageUrl(imageUrl);

  if (src) {
    return (
      <img
        src={src}
        alt={item?.title ? `Photo of ${item.title}` : 'Item photo'}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${imageClassName} ${className}`}
      />
    );
  }

  const meta = getCategoryMeta(item?.category);
  const Icon = meta.icon;
  return (
    <div
      role="img"
      aria-label={`${item?.category || 'Item'} placeholder illustration`}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg, ${meta.bg} 0%, ${meta.light} 58%, #ffffff 100%)`,
      }}
    >
      <span
        className="absolute -left-5 -top-6 h-24 w-24 rounded-full opacity-60"
        style={{ backgroundColor: '#ffffff' }}
        aria-hidden="true"
      />
      <span
        className="absolute -bottom-8 -right-4 h-28 w-28 rounded-full opacity-40"
        style={{ backgroundColor: meta.bg }}
        aria-hidden="true"
      />
      <span
        className="absolute right-5 top-5 h-2.5 w-2.5 rounded-full opacity-60"
        style={{ backgroundColor: meta.fg }}
        aria-hidden="true"
      />
      <Icon
        size={iconSize}
        strokeWidth={1.5}
        style={{ color: meta.fg }}
        className="relative"
        aria-hidden="true"
      />
    </div>
  );
}
