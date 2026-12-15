import { Link } from 'react-router-dom';
import { Facebook, Instagram, Linkedin, Twitter } from 'lucide-react';
import Logo from './Logo';
import { CATEGORIES } from '../constants';

const COMPANY_LINKS = [
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'Help', to: '/help' },
];

const SUPPORT_LINKS = [
  { label: 'Safety Tips', to: '/safety' },
  { label: 'Terms', to: '/terms' },
  { label: 'Privacy', to: '/privacy' },
  { label: 'Community Guidelines', to: '/guidelines' },
];

const LEND_LINKS = [
  { label: 'Add an Item', to: '/items/new' },
  { label: 'My Items', to: '/my-items' },
  { label: 'My Requests', to: '/requests' },
];

const SOCIALS = [
  { label: 'Instagram', href: 'https://www.instagram.com', icon: Instagram },
  { label: 'Twitter', href: 'https://twitter.com', icon: Twitter },
  { label: 'Facebook', href: 'https://www.facebook.com', icon: Facebook },
  { label: 'LinkedIn', href: 'https://www.linkedin.com', icon: Linkedin },
];

function FooterColumn({ title, links }) {
  return (
    <div>
      <h3 className="text-sm font-bold text-ink">{title}</h3>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={`${title}-${link.label}`}>
            <Link
              to={link.to}
              className="text-sm text-muted transition hover:text-primary hover:underline"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const browseLinks = CATEGORIES.slice(0, 6).map((category) => ({
    label: category,
    to: `/browse?category=${encodeURIComponent(category)}`,
  }));

  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="container-page py-12">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-2 md:col-span-3 lg:col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              The easiest way to share and borrow within your community.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {SOCIALS.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`${label} (opens in a new tab)`}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition hover:border-primary hover:text-primary"
                >
                  <Icon size={16} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
          <FooterColumn title="Browse" links={browseLinks} />
          <FooterColumn title="Company" links={COMPANY_LINKS} />
          <FooterColumn title="Support" links={SUPPORT_LINKS} />
          <FooterColumn title="Lend" links={LEND_LINKS} />
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ShareHub. Built for the community.</p>
          <p>Borrow it. Don&apos;t buy it.</p>
        </div>
      </div>
    </footer>
  );
}
