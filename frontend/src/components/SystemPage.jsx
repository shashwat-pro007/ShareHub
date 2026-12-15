import { Link } from 'react-router-dom';
import { Compass, ServerCrash, ShieldAlert } from 'lucide-react';
import { buttonStyles } from './Button';

const ICONS = {
  403: ShieldAlert,
  404: Compass,
  500: ServerCrash,
};

export default function SystemPage({
  code = '404',
  title = 'Page not found',
  message = "We couldn't find the page you were looking for.",
  actionLabel = 'Go to Home',
  actionTo = '/',
}) {
  const Icon = ICONS[code] || Compass;
  return (
    <section className="container-page flex min-h-[62vh] flex-col items-center justify-center py-14 text-center">
      <div className="relative mb-6 flex h-28 w-28 items-center justify-center">
        <span
          className="absolute inset-0 rounded-full bg-primary-soft"
          aria-hidden="true"
        />
        <span
          className="absolute -right-2 top-1 h-5 w-5 rounded-full bg-cream"
          aria-hidden="true"
        />
        <span
          className="absolute -left-3 bottom-3 h-4 w-4 rounded-full bg-lavender"
          aria-hidden="true"
        />
        <Icon
          size={46}
          strokeWidth={1.7}
          className="relative text-primary"
          aria-hidden="true"
        />
      </div>
      <p className="text-[64px] font-bold leading-none tracking-[-0.05em] text-primary sm:text-[80px]">
        {code}
      </p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {title}
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">
        {message}
      </p>
      <Link to={actionTo} className={buttonStyles('primary', 'lg', 'mt-7')}>
        {actionLabel}
      </Link>
    </section>
  );
}
