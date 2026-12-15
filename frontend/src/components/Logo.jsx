import { Link } from 'react-router-dom';
import { ArrowLeftRight } from 'lucide-react';

export default function Logo({ className = '', size = 'md' }) {
  const markSize = size === 'lg' ? 'h-11 w-11 rounded-2xl' : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'lg' ? 22 : 18;
  const textSize = size === 'lg' ? 'text-[26px]' : 'text-[22px]';

  return (
    <Link
      to="/"
      aria-label="ShareHub home"
      className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl ${className}`}
    >
      <span
        className={`flex items-center justify-center bg-primary text-white shadow-sm ${markSize}`}
        aria-hidden="true"
      >
        <ArrowLeftRight size={iconSize} strokeWidth={2.4} />
      </span>
      <span className={`font-bold tracking-[-0.03em] text-primary ${textSize}`}>
        ShareHub
      </span>
    </Link>
  );
}
