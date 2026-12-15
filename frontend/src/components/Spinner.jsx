import { Loader2 } from 'lucide-react';

export default function PageLoader({ label = 'Loading', className = 'min-h-[50vh]' }) {
  return (
    <div
      className={`flex w-full flex-col items-center justify-center gap-3 text-primary ${className}`}
      role="status"
      aria-live="polite"
    >
      <Loader2 size={32} className="animate-spin" aria-hidden="true" />
      <span className="text-sm font-medium text-muted">{label}...</span>
    </div>
  );
}
