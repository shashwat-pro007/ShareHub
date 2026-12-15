import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ClipboardList,
  Inbox,
  LogOut,
  MapPin,
  Menu,
  Package,
  Plus,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import Logo from './Logo';
import Avatar from './Avatar';
import { buttonStyles } from './Button';
import { useAuth } from '../context/AuthContext';
import { useCommunity } from '../context/CommunityContext';
import { getCommunityOptions } from '../constants';

function CommunityOptions({ user }) {
  return (
    <>
      <option value="">All communities</option>
      {getCommunityOptions(user?.community).map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </>
  );
}

function NavIconLink({ to, label, icon: Icon, badge = 0, end = false }) {
  return (
    <NavLink
      to={to}
      end={end}
      aria-label={badge > 0 ? `${label}, ${badge} pending` : label}
      className={({ isActive }) =>
        `group flex min-w-[58px] flex-col items-center gap-0.5 rounded-2xl px-1.5 py-1 text-[11px] font-semibold transition ${
          isActive ? 'text-primary' : 'text-muted hover:text-primary'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={`relative flex h-9 w-9 items-center justify-center rounded-full transition ${
              isActive
                ? 'bg-primary-soft text-primary'
                : 'text-current group-hover:bg-panel'
            }`}
          >
            <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
            {badge > 0 && (
              <span className="absolute -right-1.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                {badge > 9 ? '9+' : badge}
              </span>
            )}
          </span>
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
}

export default function Navbar() {
  const { user, pendingIncoming, logout } = useAuth();
  const { community, setCommunity } = useCommunity();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [focusSearchOnOpen, setFocusSearchOnOpen] = useState(false);
  const accountRef = useRef(null);
  const mobileSearchRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const handlePointer = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setAccountOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('pointerdown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (mobileOpen && focusSearchOnOpen) {
      mobileSearchRef.current?.focus();
      setFocusSearchOnOpen(false);
    }
  }, [mobileOpen, focusSearchOnOpen]);

  function handleSearch(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    const q = searchTerm.trim();
    if (q) params.set('q', q);
    if (community) params.set('community', community);
    const query = params.toString();
    navigate(query ? `/browse?${query}` : '/browse');
    setMobileOpen(false);
  }

  function openMobileSearch() {
    setFocusSearchOnOpen(true);
    setMobileOpen(true);
  }

  function handleLogout() {
    setAccountOpen(false);
    setMobileOpen(false);
    logout();
  }

  const countryStyle =
    'h-10 cursor-pointer appearance-none rounded-full border border-line bg-white pl-8 pr-7 text-[13px] font-medium text-body outline-none transition hover:border-primary focus:border-primary focus:ring-2 focus:ring-primary/20';

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-white/95 backdrop-blur">
      <div className="container-page flex h-[76px] items-center gap-3">
        <Logo />

        {/* Community selector, desktop only */}
        <div className="relative ml-1 hidden items-center xl:flex">
          <MapPin
            size={15}
            className="pointer-events-none absolute left-3 text-primary"
            aria-hidden="true"
          />
          <label htmlFor="navbar-community-select" className="sr-only">
            Choose community
          </label>
          <select
            id="navbar-community-select"
            value={community}
            onChange={(event) => setCommunity(event.target.value)}
            className={`${countryStyle} max-w-[188px]`}
            title="Choose community"
          >
            <CommunityOptions user={user} />
          </select>
          <ChevronDown
            size={14}
            className="pointer-events-none absolute right-2.5 text-muted"
            aria-hidden="true"
          />
        </div>

        {/* Search bar, desktop */}
        <form
          onSubmit={handleSearch}
          role="search"
          className="hidden min-w-0 flex-1 items-center rounded-full border border-line bg-[#F7F8FA] py-1 pl-4 pr-1 transition focus-within:border-primary focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/15 lg:flex"
        >
          <Search size={17} className="shrink-0 text-muted" aria-hidden="true" />
          <label htmlFor="navbar-search" className="sr-only">
            Search items
          </label>
          <input
            id="navbar-search"
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Find books, tools, calculators and more..."
            className="h-9 min-w-0 flex-1 bg-transparent px-3 text-sm text-body outline-none placeholder:text-muted/90"
          />
          <span className="hidden h-6 w-px bg-line xl:block" aria-hidden="true" />
          <div className="relative hidden items-center xl:flex">
            <label htmlFor="navbar-search-community" className="sr-only">
              Community
            </label>
            <select
              id="navbar-search-community"
              value={community}
              onChange={(event) => setCommunity(event.target.value)}
              className="h-9 max-w-[158px] cursor-pointer appearance-none rounded-full bg-transparent pl-2 pr-6 text-[13px] font-medium text-body outline-none"
            >
              <CommunityOptions user={user} />
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-1 text-muted"
              aria-hidden="true"
            />
          </div>
          <button
            type="submit"
            aria-label="Search"
            className="ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white transition hover:bg-primary-dark focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Search size={17} aria-hidden="true" />
          </button>
        </form>

        {/* Desktop account area */}
        <div className="ml-auto hidden items-center gap-1 lg:flex">
          {user ? (
            <>
              <NavIconLink to="/requests" label="Requests" icon={ClipboardList} />
              <NavIconLink
                to="/incoming"
                label="Incoming"
                icon={Inbox}
                badge={pendingIncoming}
              />
              <NavIconLink to="/my-items" label="My Items" icon={Package} />

              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  aria-label="Account menu"
                  className={`flex min-w-[58px] flex-col items-center gap-0.5 rounded-2xl px-1.5 py-1 text-[11px] font-semibold transition ${
                    accountOpen ? 'text-primary' : 'text-muted hover:text-primary'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                      accountOpen ? 'bg-primary-soft' : 'bg-panel'
                    }`}
                  >
                    <Avatar name={user.name} size="sm" className="h-8 w-8 text-[10px]" />
                  </span>
                  <span>Account</span>
                </button>

                {accountOpen && (
                  <div
                    role="menu"
                    aria-label="Account menu"
                    className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-line bg-white p-2 shadow-soft"
                  >
                    <div className="border-b border-line px-3 pb-3 pt-2">
                      <p className="truncate text-sm font-bold text-ink">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary">
                        <MapPin size={11} aria-hidden="true" />
                        {user.community}
                      </span>
                    </div>
                    <div className="py-1">
                      <Link
                        role="menuitem"
                        to="/requests"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-body transition hover:bg-panel"
                      >
                        <ClipboardList size={16} aria-hidden="true" />
                        My Requests
                      </Link>
                      <Link
                        role="menuitem"
                        to="/incoming"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-body transition hover:bg-panel"
                      >
                        <Inbox size={16} aria-hidden="true" />
                        Incoming Requests
                        {pendingIncoming > 0 && (
                          <span className="ml-auto rounded-full bg-amber/15 px-2 py-0.5 text-[11px] font-bold text-amber">
                            {pendingIncoming}
                          </span>
                        )}
                      </Link>
                      <Link
                        role="menuitem"
                        to="/my-items"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-body transition hover:bg-panel"
                      >
                        <Package size={16} aria-hidden="true" />
                        My Items
                      </Link>
                    </div>
                    <div className="border-t border-line pt-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-danger transition hover:bg-red-50"
                      >
                        <LogOut size={16} aria-hidden="true" />
                        Log out
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <Link
                to="/items/new"
                className={buttonStyles('primary', 'md', 'ml-2 h-10 px-4')}
              >
                <Plus size={17} strokeWidth={2.4} aria-hidden="true" />
                Lend
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-body transition hover:text-primary"
              >
                Login
              </Link>
              <Link to="/signup" className={buttonStyles('primary', 'md', 'h-10')}>
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile actions */}
        <div className="ml-auto flex items-center gap-1 lg:hidden">
          <button
            type="button"
            onClick={openMobileSearch}
            aria-label="Open search"
            className="flex h-10 w-10 items-center justify-center rounded-full text-body transition hover:bg-panel"
          >
            <Search size={21} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            className="flex h-10 w-10 items-center justify-center rounded-full text-body transition hover:bg-panel"
          >
            {mobileOpen ? (
              <X size={23} aria-hidden="true" />
            ) : (
              <Menu size={23} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div
          id="mobile-menu"
          className="border-t border-line bg-white lg:hidden"
        >
          <div className="container-page max-h-[calc(100vh-76px)] space-y-4 overflow-y-auto py-4">
            <form onSubmit={handleSearch} role="search" className="space-y-3">
              <div className="flex items-center rounded-full border border-line bg-[#F7F8FA] py-1 pl-4 pr-1 focus-within:border-primary focus-within:bg-white">
                <Search size={17} className="shrink-0 text-muted" aria-hidden="true" />
                <label htmlFor="mobile-search" className="sr-only">
                  Search items
                </label>
                <input
                  ref={mobileSearchRef}
                  id="mobile-search"
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Find books, tools, calculators and more..."
                  className="h-10 min-w-0 flex-1 bg-transparent px-3 text-sm text-body outline-none placeholder:text-muted/90"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-white"
                >
                  <Search size={17} aria-hidden="true" />
                </button>
              </div>
              <div className="relative flex items-center">
                <MapPin
                  size={15}
                  className="pointer-events-none absolute left-3.5 text-primary"
                  aria-hidden="true"
                />
                <label htmlFor="mobile-community" className="sr-only">
                  Community
                </label>
                <select
                  id="mobile-community"
                  value={community}
                  onChange={(event) => setCommunity(event.target.value)}
                  className={`${countryStyle} h-11 w-full`}
                >
                  <CommunityOptions user={user} />
                </select>
                <ChevronDown
                  size={15}
                  className="pointer-events-none absolute right-3.5 text-muted"
                  aria-hidden="true"
                />
              </div>
            </form>

            <nav aria-label="Mobile navigation" className="flex flex-col">
              <Link
                to="/browse"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-body hover:bg-panel"
              >
                <Search size={18} aria-hidden="true" />
                Browse items
              </Link>
              {user ? (
                <>
                  <NavLink
                    to="/requests"
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${
                        isActive ? 'bg-primary-soft text-primary' : 'text-body hover:bg-panel'
                      }`
                    }
                  >
                    <ClipboardList size={18} aria-hidden="true" />
                    My Requests
                  </NavLink>
                  <NavLink
                    to="/incoming"
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${
                        isActive ? 'bg-primary-soft text-primary' : 'text-body hover:bg-panel'
                      }`
                    }
                  >
                    <Inbox size={18} aria-hidden="true" />
                    Incoming Requests
                    {pendingIncoming > 0 && (
                      <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">
                        {pendingIncoming > 9 ? '9+' : pendingIncoming}
                      </span>
                    )}
                  </NavLink>
                  <NavLink
                    to="/my-items"
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold ${
                        isActive ? 'bg-primary-soft text-primary' : 'text-body hover:bg-panel'
                      }`
                    }
                  >
                    <Package size={18} aria-hidden="true" />
                    My Items
                  </NavLink>
                  <div className="mt-3 flex items-center gap-3 rounded-2xl bg-panel px-3 py-3">
                    <Avatar name={user.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.community}</p>
                    </div>
                  </div>
                  <Link
                    to="/items/new"
                    onClick={() => setMobileOpen(false)}
                    className={buttonStyles('primary', 'lg', 'mt-3 w-full')}
                  >
                    <Plus size={18} aria-hidden="true" />
                    Lend an item
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className={buttonStyles('dangerOutline', 'md', 'mt-2 w-full')}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    Log out
                  </button>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className={buttonStyles('outline', 'lg')}
                  >
                    <UserRound size={17} aria-hidden="true" />
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className={buttonStyles('primary', 'lg')}
                  >
                    Sign up
                  </Link>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
