import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { safeNextPath } from '../constants';
import PageLoader from './Spinner';

export function ProtectedRoute() {
  const { user, checkingSession, sessionExpired } = useAuth();
  const location = useLocation();

  if (checkingSession) {
    return <PageLoader label="Checking your session" className="min-h-[60vh]" />;
  }
  if (!user) {
    const next = `${location.pathname}${location.search}`;
    const params = new URLSearchParams();
    if (sessionExpired) params.set('expired', '1');
    if (next && next !== '/') params.set('next', next);
    const query = params.toString();
    return (
      <Navigate
        to={`/login${query ? `?${query}` : ''}`}
        replace
        state={{ from: location }}
      />
    );
  }
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, checkingSession } = useAuth();
  const [searchParams] = useSearchParams();

  if (checkingSession && !user) {
    return <PageLoader label="Checking your session" className="min-h-screen" />;
  }
  if (user) {
    return <Navigate to={safeNextPath(searchParams.get('next'))} replace />;
  }
  return <Outlet />;
}
