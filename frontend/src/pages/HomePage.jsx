import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CalendarCheck,
  Calculator,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  MapPin,
  PackageOpen,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';
import { useCommunity } from '../context/CommunityContext';
import { CATEGORIES, POPULAR_SEARCHES } from '../constants';
import { getCategoryMeta } from '../categoryMeta';
import HeroIllustration from '../components/HeroIllustration';
import ItemCard from '../components/ItemCard';
import { CarouselSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { buttonStyles } from '../components/Button';

function MapPinsArt() {
  return (
    <div className="pointer-events-none absolute inset-y-0 right-0 w-[58%]" aria-hidden="true">
      <svg
        viewBox="0 0 320 320"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <rect x="38" y="20" width="270" height="290" rx="46" fill="#D9EFEA" />
        <path
          d="M50 105c55-8 76 28 130 22s70-42 120-24"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M112 24c14 64-12 98 16 150s52 44 48 122"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="11"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M52 246c56-22 102 10 152-10s62-52 106-42"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="9"
          strokeLinecap="round"
          opacity="0.7"
        />
        <rect x="152" y="48" width="44" height="32" rx="10" fill="#F2FAF8" opacity="0.85" />
        <rect x="214" y="144" width="50" height="34" rx="10" fill="#F2FAF8" opacity="0.85" />
        <rect x="132" y="208" width="52" height="38" rx="10" fill="#F2FAF8" opacity="0.85" />
        <circle cx="86" cy="182" r="22" fill="#C7E6DF" opacity="0.7" />
      </svg>

      <div className="absolute right-[16%] top-[10%] flex rotate-[-6deg] items-center gap-2 rounded-2xl border border-white bg-white px-3 py-2.5 shadow-card">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFF3D6] text-[#B45309]">
          <Calculator size={15} />
        </span>
        <span className="text-[11px] font-semibold text-ink">Calculator</span>
      </div>
      <div className="absolute right-[3%] top-[42%] flex rotate-[5deg] items-center gap-2 rounded-2xl border border-white bg-white px-3 py-2.5 shadow-card">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <BookOpen size={15} />
        </span>
        <span className="text-[11px] font-semibold text-ink">Textbooks</span>
      </div>
      <div className="absolute bottom-[9%] right-[28%] flex rotate-[7deg] items-center gap-2 rounded-2xl border border-white bg-white px-3 py-2.5 shadow-card">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lavender text-purple">
          <Wrench size={15} />
        </span>
        <span className="text-[11px] font-semibold text-ink">Drill</span>
      </div>
      <span className="absolute left-[18%] top-[50%] flex h-9 w-9 rotate-[-10deg] items-center justify-center rounded-full bg-white text-primary shadow-card">
        <MapPin size={16} />
      </span>
      <span className="absolute right-[12%] top-[72%] h-3 w-3 rounded-full bg-yellow" />
    </div>
  );
}

function SimplePromoArt() {
  return (
    <div className="pointer-events-none absolute bottom-5 right-5 hidden items-end sm:flex" aria-hidden="true">
      <span className="mr-[-14px] flex h-14 w-14 rotate-[-10deg] items-center justify-center rounded-2xl bg-white text-purple shadow-card">
        <Wrench size={24} />
      </span>
      <span className="flex h-16 w-16 rotate-[8deg] items-center justify-center rounded-2xl bg-white text-primary shadow-card">
        <BookOpen size={26} />
      </span>
    </div>
  );
}

export default function HomePage() {
  usePageTitle('Home');
  const navigate = useNavigate();
  const { community } = useCommunity();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const carouselRef = useRef(null);
  const [arrows, setArrows] = useState({ left: false, right: false });

  useEffect(() => {
    let active = true;
    setStatus({ loading: true, error: null });
    const params = { limit: 10, sort: 'newest' };
    if (community) params.community = community;

    api
      .get('/items', { params })
      .then(({ data }) => {
        if (!active) return;
        setRecent(data.items || []);
        setStatus({ loading: false, error: null });
      })
      .catch((error) => {
        if (!active) return;
        setStatus({ loading: false, error: getErrorMessage(error) });
      });

    return () => {
      active = false;
    };
  }, [community, reloadKey]);

  const updateArrows = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    setArrows({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(updateArrows);
    window.addEventListener('resize', updateArrows);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', updateArrows);
    };
  }, [recent, status.loading, updateArrows]);

  function browseUrl(extra = {}) {
    const params = new URLSearchParams();
    if (extra.q) params.set('q', extra.q);
    if (extra.category) params.set('category', extra.category);
    if (extra.community) params.set('community', extra.community);
    const queryString = params.toString();
    return queryString ? `/browse?${queryString}` : '/browse';
  }

  function handleHeroSearch(event) {
    event.preventDefault();
    navigate(browseUrl({ q: query.trim(), community }));
  }

  function scrollCarousel(direction) {
    const el = carouselRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction * Math.max(el.clientWidth * 0.7, 260),
      behavior: 'smooth',
    });
  }

  const viewAllUrl = browseUrl({ community });

  return (
    <div className="container-page pb-4 pt-5 sm:pt-6">
      {/* Hero */}
      <section className="rounded-hero bg-panel px-6 py-8 sm:px-10 sm:py-10 lg:px-12 lg:py-11">
        <div className="grid items-center gap-8 lg:grid-cols-[1.06fr_0.94fr]">
          <div>
            <h1 className="text-[38px] font-bold leading-[1.05] tracking-[-0.035em] text-ink sm:text-[48px]">
              Borrow it.
              <br />
              <span className="text-primary">Don&apos;t buy it.</span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted sm:text-base">
              Share and borrow items with people in your community.
            </p>

            <form
              onSubmit={handleHeroSearch}
              role="search"
              className="mt-7 flex flex-col gap-2 rounded-[24px] border border-line/70 bg-white p-2 shadow-soft sm:flex-row sm:items-center sm:rounded-full"
            >
              <div className="flex flex-1 items-center gap-2 px-3">
                <label htmlFor="hero-search" className="sr-only">
                  What are you looking for?
                </label>
                <input
                  id="hero-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="What are you looking for?"
                  className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-body outline-none placeholder:text-muted/85"
                />
              </div>
              <button
                type="submit"
                className={buttonStyles('primary', 'lg', 'w-full shrink-0 px-8 sm:w-auto')}
              >
                Search
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <span className="mr-1 text-sm font-semibold text-body">
                Popular searches:
              </span>
              {POPULAR_SEARCHES.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigate(browseUrl({ q: item.query, community }))}
                  className="rounded-full border border-body/20 bg-white/60 px-4 py-1.5 text-[13px] font-medium text-body transition hover:border-primary hover:bg-white hover:text-primary"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="hidden items-center justify-center md:flex lg:justify-end">
            <HeroIllustration />
          </div>
        </div>
      </section>

      {/* Browse by category */}
      <section className="mt-8 rounded-panel border border-line bg-white px-5 py-6 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold tracking-tight text-primary sm:text-2xl">
            Browse by Category
          </h2>
          <Link to={viewAllUrl} className="link-teal">
            View all categories
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="no-scrollbar mt-6 flex items-start justify-between gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((category) => {
            const meta = getCategoryMeta(category);
            const Icon = meta.icon;
            return (
              <button
                key={category}
                type="button"
                onClick={() => navigate(browseUrl({ category, community }))}
                className="group flex min-w-[82px] flex-col items-center gap-2.5 rounded-2xl px-1 py-1 text-center"
              >
                <span
                  className="flex h-16 w-16 items-center justify-center rounded-full transition-transform duration-200 group-hover:-translate-y-1"
                  style={{ backgroundColor: meta.bg, color: meta.fg }}
                  aria-hidden="true"
                >
                  <Icon size={26} strokeWidth={1.8} />
                </span>
                <span className="text-[13px] font-medium text-body transition group-hover:text-primary">
                  {category}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate(viewAllUrl)}
            className="group flex min-w-[82px] flex-col items-center gap-2.5 rounded-2xl px-1 py-1 text-center"
          >
            <span
              className="flex h-16 w-16 items-center justify-center rounded-full bg-panel text-body transition-transform duration-200 group-hover:-translate-y-1"
              aria-hidden="true"
            >
              <LayoutGrid size={25} strokeWidth={1.8} />
            </span>
            <span className="text-[13px] font-medium text-body transition group-hover:text-primary">
              More
            </span>
          </button>
        </div>
      </section>

      {/* Recently added */}
      <section className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="section-title">Recently Added</h2>
            <p className="mt-1 text-sm text-muted">
              Fresh listings{community ? ` in ${community}` : ' from every community'}.
            </p>
          </div>
          <Link to={viewAllUrl} className="link-teal">
            View all
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="relative mt-5">
          {status.loading && <CarouselSkeleton count={5} />}

          {!status.loading && status.error && (
            <ErrorState
              compact
              title="Could not load items"
              message={status.error}
              onRetry={() => setReloadKey((key) => key + 1)}
            />
          )}

          {!status.loading && !status.error && recent.length === 0 && (
            <div className="rounded-panel border border-dashed border-line bg-[#FAFAFA]">
              <EmptyState
                icon={PackageOpen}
                title="No items listed yet"
                description={
                  community
                    ? `Nothing has been added in ${community} yet. Be the first to share something.`
                    : 'Nothing has been added yet. Be the first to share something.'
                }
                action={
                  <Link to="/items/new" className={buttonStyles('primary', 'md')}>
                    Add your first item
                  </Link>
                }
              />
            </div>
          )}

          {!status.loading && !status.error && recent.length > 0 && (
            <>
              <div
                ref={carouselRef}
                onScroll={updateArrows}
                className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pt-1"
              >
                {recent.map((item) => (
                  <div
                    key={item.id}
                    className="w-[230px] shrink-0 snap-start sm:w-[260px] lg:w-[calc((100%-64px)/5)] lg:min-w-[210px]"
                  >
                    <ItemCard item={item} />
                  </div>
                ))}
              </div>

              {arrows.left && (
                <button
                  type="button"
                  onClick={() => scrollCarousel(-1)}
                  aria-label="Scroll to previous items"
                  className="absolute left-0 top-1/2 hidden h-11 w-11 -translate-x-1 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-body shadow-card transition hover:bg-primary hover:text-white sm:flex"
                >
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
              )}
              {arrows.right && (
                <button
                  type="button"
                  onClick={() => scrollCarousel(1)}
                  aria-label="Scroll to more items"
                  className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 translate-x-1 items-center justify-center rounded-full border border-line bg-white text-body shadow-card transition hover:bg-primary hover:text-white"
                >
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Promo cards */}
      <section className="mt-12 grid gap-5 lg:grid-cols-2" aria-label="How ShareHub helps">
        <div className="relative flex min-h-[330px] flex-col justify-between overflow-hidden rounded-panel bg-primary-soft p-7 sm:p-9 lg:row-span-2 lg:min-h-[380px]">
          <div className="relative z-10 max-w-[58%] sm:max-w-[52%]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1 text-xs font-semibold text-primary">
              <MapPin size={13} aria-hidden="true" />
              {community || 'Near you'}
            </span>
            <h2 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-ink sm:text-[28px]">
              Popular in your community
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-body/75">
              See what neighbours are lending and borrowing right now.
            </p>
            <Link
              to={browseUrl({ community })}
              className={buttonStyles('dark', 'md', 'mt-6')}
            >
              Explore Now
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <MapPinsArt />
        </div>

        <div className="relative flex min-h-[180px] items-center overflow-hidden rounded-panel bg-lavender p-7 sm:pr-36">
          <div className="relative z-10 max-w-[62%] sm:max-w-none">
            <h2 className="text-xl font-bold tracking-tight text-ink">
              Lend in Seconds
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-body/75">
              Add your item in under a minute and help your community.
            </p>
            <Link
              to="/items/new"
              className={buttonStyles('purple', 'md', 'mt-5')}
            >
              Lend Now
            </Link>
          </div>
          <SimplePromoArt />
        </div>

        <div className="relative flex min-h-[180px] items-center overflow-hidden rounded-panel bg-cream p-7 sm:pr-36">
          <div className="relative z-10 max-w-[64%] sm:max-w-none">
            <h2 className="text-xl font-bold tracking-tight text-ink">
              Borrow with Confidence
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-body/75">
              Owner approval and clear return dates keep sharing safe.
            </p>
            <a href="#trust" className={buttonStyles('yellow', 'md', 'mt-5')}>
              Learn more
            </a>
          </div>
          <div
            className="pointer-events-none absolute bottom-5 right-6 hidden h-20 w-20 items-center justify-center rounded-full bg-[#DCFCE7] text-success shadow-sm sm:flex"
            aria-hidden="true"
          >
            <ShieldCheck size={38} strokeWidth={1.8} />
            <span className="absolute -right-1 top-0 h-4 w-4 rounded-full bg-yellow" />
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section
        id="trust"
        className="mt-10 scroll-mt-24 rounded-panel border border-line bg-white"
        aria-label="Why ShareHub is safe"
      >
        <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[
            {
              icon: BadgeCheck,
              title: 'Verified Members',
              text: 'People from your own community.',
              bg: '#E6F4F1',
              fg: '#0B5D5A',
            },
            {
              icon: UserCheck,
              title: 'Owner Approval',
              text: 'Owners choose who borrows.',
              bg: '#EDE9FB',
              fg: '#5B3FD6',
            },
            {
              icon: CalendarCheck,
              title: 'Clear Return Dates',
              text: 'Everyone knows when items are due.',
              bg: '#FFF3D6',
              fg: '#B45309',
            },
          ].map(({ icon: Icon, title, text, bg, fg }) => (
            <div key={title} className="flex items-start gap-3.5 p-6">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: bg, color: fg }}
                aria-hidden="true"
              >
                <Icon size={21} strokeWidth={1.9} />
              </span>
              <div>
                <h3 className="text-sm font-bold text-ink">{title}</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
