import { RefreshCw, ServerCrash } from 'lucide-react';
import { buttonStyles } from './Button';

export default function AppErrorFallback({ resetErrorBoundary }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-16 text-center">
      <div className="relative mb-6 flex h-24 w-24 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-primary-soft" aria-hidden="true" />
        <ServerCrash
          size={42}
          strokeWidth={1.7}
          className="relative text-primary"
          aria-hidden="true"
        />
      </div>
      <p className="text-[64px] font-bold leading-none tracking-[-0.05em] text-primary">
        500
      </p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Something went wrong
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
        An unexpected error stopped this page. Your data is safe. Try again, or go
        back to the home page.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={resetErrorBoundary}
          className={buttonStyles('primary', 'lg')}
        >
          <RefreshCw size={16} aria-hidden="true" />
          Retry
        </button>
        <a href="/" className={buttonStyles('outline', 'lg')}>
          Go to Home
        </a>
      </div>
    </div>
  );
}
