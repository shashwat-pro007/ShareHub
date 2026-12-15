import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PackageSearch,
  Search,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../api/client';
import {
  CATEGORIES,
  SORT_OPTIONS,
  getCommunityOptions,
  PAGE_SIZE as LIMIT,
} from '../constants';
import { useAuth } from '../context/AuthContext';
import { useCommunity } from '../context/CommunityContext';
import usePageTitle from '../hooks/usePageTitle';
import ItemCard from '../components/ItemCard';
import { ItemGridSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import Button, { buttonStyles } from '../components/Button';

const AVAILABILITY_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Available now' },
  { value: 'false', label: 'Borrowed now' },
];

function pageButtons(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const pages = [1];
  if (current > 4) pages.push('left-gap');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (current < total - 3) pages.push('right-gap');
  pages.push(total);
  return pages;
}

export default function BrowsePage() {
  usePageTitle('Browse');
  const { user } = useAuth();
  const { community: globalCommunity, setCommunity } = useCommunity();
  const [searchParams, setSearchParams] = useSearchParams();
  const resultTopRef = useRef(null);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const available = searchParams.get('available') || '';
  const community = searchParams.get('community') || '';
  const sort = searchParams.get('sort') || 'newest';
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [queryInput, setQueryInput] = useState(q);
  const prevGlobalCommunityRef = useRef(globalCommunity);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // On first load, take the community from the URL when present. Otherwise use
  // the navbar's remembered community (the URL has no param for "All").
  useEffect(() => {
    const urlCommunity = searchParams.get('community') || '';
    if (urlCommunity) {
      if (urlCommunity !== globalCommunity) setCommunity(urlCommunity);
    } else if (globalCommunity) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('community', globalCommunity);
          return next;
        },
        { replace: true },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When the navbar selector changes later, copy that choice into the URL.
  // Filter changes call setCommunity and update the URL together, so this is
  // a no-op for them once the render settles.
  useEffect(() => {
    if (prevGlobalCommunityRef.current === globalCommunity) return;
    prevGlobalCommunityRef.current = globalCommunity;
    const urlCommunity = searchParams.get('community') || '';
    if (urlCommunity === globalCommunity) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (globalCommunity) next.set('community', globalCommunity);
        else next.delete('community');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [globalCommunity]);

  // Reflect back/forward URL changes in the search input.
  useEffect(() => {
    setQueryInput(q);
  }, [q]);

  // Debounced search: update the URL only after typing pauses.
  useEffect(() => {
    const trimmed = queryInput.trim();
    if (trimmed === q) return undefined;
    const timer = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) next.set('q', trimmed);
          else next.delete('q');
          next.delete('page');
          return next;
        },
        { replace: true },
      );
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryInput, q]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = { page, limit: LIMIT, sort };
    if (q) params.q = q;
    if (category) params.category = category;
    if (available) params.available = available;
    if (community) params.community = community;

    api
      .get('/items', { params })
      .then(({ data: response }) => {
        if (!active) return;
        setData(response);
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(getErrorMessage(requestError));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, category, available, community, sort, page, reloadKey]);

  function updateParam(name, value, { resetPage = true } = {}) {
    if (name === 'community') setCommunity(value);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === '' || value === null || value === undefined) next.delete(name);
      else next.set(name, value);
      if (resetPage) next.delete('page');
      return next;
    });
  }

  function clearAll() {
    setCommunity('');
    setQueryInput('');
    setSearchParams({});
  }

  function goToPage(nextPage) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextPage <= 1) next.delete('page');
      else next.set('page', String(nextPage));
      return next;
    });
    requestAnimationFrame(() => {
      const top = resultTopRef.current?.getBoundingClientRect().top ?? 0;
      window.scrollTo({
        top: Math.max(0, window.scrollY + top - 96),
        behavior: 'smooth',
      });
    });
  }

  const activeFiltersCount = [q, category, available, community].filter(Boolean).length;
  const hasActiveFilters = activeFiltersCount > 0;
  const total = data?.total ?? 0;
  const totalPages = data?.pages ?? 0;

  return (
    <div className="container-page pb-4 pt-6 sm:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
            {q ? (
              <>
                Results for <span className="text-primary">&ldquo;{q}&rdquo;</span>
              </>
            ) : (
              'Browse items'
            )}
          </h1>
          <p className="mt-1.5 text-sm text-muted" aria-live="polite">
            {loading
              ? 'Finding items...'
              : error
                ? 'Could not load items right now.'
                : `${total} ${total === 1 ? 'item' : 'items'} found${
                    community ? ` in ${community}` : ' across all communities'
                  }`}
          </p>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-sm font-semibold text-body transition hover:border-primary hover:text-primary"
          >
            <X size={15} aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>

      {/* Filter bar */}
      <section
        className="mt-5 rounded-panel border border-line bg-white p-4 sm:p-5"
        aria-label="Filter items"
      >
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative min-w-0 flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <label htmlFor="browse-search" className="sr-only">
              Search items
            </label>
            <input
              id="browse-search"
              type="search"
              value={queryInput}
              onChange={(event) => setQueryInput(event.target.value)}
              placeholder="Search items by title or description..."
              className="input-pill pl-11 pr-11"
            />
            {queryInput && (
              <button
                type="button"
                onClick={() => setQueryInput('')}
                aria-label="Clear search text"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-panel hover:text-body"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <label htmlFor="filter-category" className="sr-only">
                Category
              </label>
              <select
                id="filter-category"
                value={category}
                onChange={(event) => updateParam('category', event.target.value)}
                className="h-11 cursor-pointer appearance-none rounded-full border border-line bg-white pl-4 pr-9 text-sm font-medium text-body outline-none transition hover:border-primary focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>

            <div className="relative">
              <label htmlFor="filter-community" className="sr-only">
                Community
              </label>
              <select
                id="filter-community"
                value={community}
                onChange={(event) => updateParam('community', event.target.value)}
                className="h-11 max-w-[190px] cursor-pointer appearance-none rounded-full border border-line bg-white pl-4 pr-9 text-sm font-medium text-body outline-none transition hover:border-primary focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                <option value="">All communities</option>
                {getCommunityOptions(user?.community).map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>

            <div className="relative">
              <label htmlFor="filter-sort" className="sr-only">
                Sort by
              </label>
              <select
                id="filter-sort"
                value={sort}
                onChange={(event) =>
                  updateParam('sort', event.target.value === 'newest' ? '' : event.target.value)
                }
                className="h-11 cursor-pointer appearance-none rounded-full border border-line bg-white pl-4 pr-9 text-sm font-medium text-body outline-none transition hover:border-primary focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[13px] font-semibold text-muted">
            Availability:
          </span>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter by availability"
          >
            {AVAILABILITY_OPTIONS.map((option) => {
              const selected = available === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => updateParam('available', option.value)}
                  className={`h-9 rounded-full border px-4 text-[13px] font-semibold transition ${
                    selected
                      ? 'border-primary bg-primary text-white'
                      : 'border-line bg-white text-body hover:border-primary hover:text-primary'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Results */}
      <section ref={resultTopRef} className="mt-7 scroll-mt-24" aria-label="Search results">
        {loading && <ItemGridSkeleton count={8} />}

        {!loading && error && (
          <ErrorState
            title="Could not load items"
            message={error}
            onRetry={() => setReloadKey((key) => key + 1)}
          />
        )}

        {!loading && !error && data && data.items.length === 0 && (
          <div className="rounded-panel border border-dashed border-line bg-[#FAFAFA]">
            {total > 0 && page > totalPages ? (
              <EmptyState
                icon={PackageSearch}
                title="This page has no items"
                description="The page number is past the last page of results."
                action={
                  <Button onClick={() => goToPage(1)}>Go to first page</Button>
                }
              />
            ) : hasActiveFilters ? (
              <EmptyState
                icon={PackageSearch}
                title="No items found"
                description={
                  q
                    ? `No results for "${q}". Try a different search or clear the filters.`
                    : 'No items match these filters. Try changing them or clear the filters.'
                }
                action={<Button onClick={clearAll}>Clear filters</Button>}
              />
            ) : (
              <EmptyState
                icon={PackageSearch}
                title="No items listed yet"
                description="Nothing has been added to ShareHub yet. Be the first to share something."
                action={
                  <Link to="/items/new" className={buttonStyles('primary', 'md')}>
                    Add your first item
                  </Link>
                }
              />
            )}
          </div>
        )}

        {!loading && !error && data && data.items.length > 0 && (
          <>
            <div className="grid animate-fadeIn grid-cols-1 gap-5 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
              {data.items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="mt-9 flex flex-wrap items-center justify-center gap-2"
                aria-label="Pagination"
              >
                <button
                  type="button"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1}
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-line bg-white px-4 text-sm font-semibold text-body transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                  Previous
                </button>

                {pageButtons(page, totalPages).map((item) =>
                  typeof item === 'number' ? (
                    <button
                      key={`page-${item}`}
                      type="button"
                      onClick={() => goToPage(item)}
                      aria-label={`Go to page ${item}`}
                      aria-current={item === page ? 'page' : undefined}
                      className={`h-10 min-w-[40px] rounded-full border px-3 text-sm font-semibold transition ${
                        item === page
                          ? 'border-primary bg-primary text-white'
                          : 'border-line bg-white text-body hover:border-primary hover:text-primary'
                      }`}
                    >
                      {item}
                    </button>
                  ) : (
                    <span
                      key={item}
                      className="px-1 text-sm font-semibold text-muted"
                      aria-hidden="true"
                    >
                      &hellip;
                    </span>
                  ),
                )}

                <button
                  type="button"
                  onClick={() => goToPage(page + 1)}
                  disabled={page >= totalPages}
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-line bg-white px-4 text-sm font-semibold text-body transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
