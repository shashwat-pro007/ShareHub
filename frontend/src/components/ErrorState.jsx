import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = 'Something went wrong',
  message = 'Something went wrong. Please try again.',
  onRetry,
  retryLabel = 'Retry',
  compact = false,
  className = '',
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center px-4 text-center ${
        compact ? 'py-10' : 'py-16'
      } ${className}`}
    >
      <span
        className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-danger"
        aria-hidden="true"
      >
        <AlertCircle size={28} strokeWidth={1.9} />
      </span>
      <h3 className="mt-4 text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">
        {message}
      </p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry} className="mt-5">
          <RefreshCw size={15} aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
