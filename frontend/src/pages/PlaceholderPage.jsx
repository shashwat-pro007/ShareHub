import { Link, useLocation } from 'react-router-dom';
import { FileText } from 'lucide-react';
import usePageTitle from '../hooks/usePageTitle';
import { buttonStyles } from '../components/Button';

const PAGES = {
  '/about': {
    title: 'About ShareHub',
    text: 'ShareHub is a community resource sharing app for colleges, hostels, and residential societies. Borrow it. Don\'t buy it.',
  },
  '/contact': {
    title: 'Contact',
    text: 'A contact form and support inbox are not part of this hackathon build. Reach out to your community coordinator for help with a listing.',
  },
  '/help': {
    title: 'Help',
    text: 'Browse items, send a borrow request, and wait for the owner to approve it. Once approved, the owner marks the item as handed over, then as returned when you give it back.',
  },
  '/safety': {
    title: 'Safety Tips',
    text: 'Meet in a public place inside your community, check the item together at handover, and agree on the return date before you borrow.',
  },
  '/terms': {
    title: 'Terms of Use',
    text: 'Full terms are not part of this hackathon build. Use ShareHub respectfully, return items on time, and only list items you own.',
  },
  '/privacy': {
    title: 'Privacy',
    text: 'Full privacy terms are not part of this hackathon build. ShareHub stores your name, email, community, listings, and borrow requests to run the service.',
  },
  '/guidelines': {
    title: 'Community Guidelines',
    text: 'Be kind and clear. List items honestly, return them in the same condition, and respect the owner\'s decision on every request.',
  },
};

export default function PlaceholderPage() {
  const { pathname } = useLocation();
  const page = PAGES[pathname] || {
    title: 'Coming soon',
    text: 'This page is not part of the hackathon build yet.',
  };
  usePageTitle(page.title);

  return (
    <section className="container-page py-14 sm:py-20">
      <div className="mx-auto max-w-2xl rounded-panel border border-line bg-[#FAFAFA] px-6 py-12 text-center sm:px-10">
        <span
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary"
          aria-hidden="true"
        >
          <FileText size={28} strokeWidth={1.8} />
        </span>
        <span className="mt-4 inline-block rounded-full bg-lavender px-3 py-1 text-xs font-semibold text-purple">
          Not in the MVP
        </span>
        <h1 className="mt-3 text-[28px] font-bold tracking-[-0.03em] text-ink">
          {page.title}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-[15px] leading-relaxed text-muted">
          {page.text}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/" className={buttonStyles('primary', 'md')}>
            Go to Home
          </Link>
          <Link to="/browse" className={buttonStyles('outline', 'md')}>
            Browse items
          </Link>
        </div>
      </div>
    </section>
  );
}
