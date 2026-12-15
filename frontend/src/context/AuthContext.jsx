import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../api/client';
import { TOKEN_KEY, USER_KEY } from '../constants';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(readStoredUser);
  const [checkingSession, setCheckingSession] = useState(
    () => Boolean(localStorage.getItem(TOKEN_KEY)) && !readStoredUser(),
  );
  const [pendingIncoming, setPendingIncoming] = useState(0);
  const [sessionExpired, setSessionExpired] = useState(false);

  const applySession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setToken(data.access_token);
    setUser(data.user);
    setSessionExpired(false);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    setPendingIncoming(0);
  }, []);

  const refreshPendingIncoming = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setPendingIncoming(0);
      return 0;
    }
    try {
      const { data } = await api.get('/me/incoming');
      const pending = data?.counts?.pending ?? 0;
      setPendingIncoming(pending);
      return pending;
    } catch {
      return 0;
    }
  }, []);

  const login = useCallback(
    async (credentials) => {
      const { data } = await api.post('/auth/login', credentials);
      applySession(data);
      refreshPendingIncoming();
      return data.user;
    },
    [applySession, refreshPendingIncoming],
  );

  const signup = useCallback(
    async (payload) => {
      const { data } = await api.post('/auth/signup', payload);
      applySession(data);
      refreshPendingIncoming();
      return data.user;
    },
    [applySession, refreshPendingIncoming],
  );

  const logout = useCallback(() => {
    setSessionExpired(false);
    clearSession();
    navigate('/login', { replace: true });
    toast.success('Logged out');
  }, [clearSession, navigate]);

  // Validate a stored token on first load. Keep the cached user on network errors.
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    if (!storedToken) {
      setCheckingSession(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const { data } = await api.get('/auth/me');
        if (!active) return;
        localStorage.setItem(USER_KEY, JSON.stringify(data));
        setUser(data);
        setToken(storedToken);
      } catch {
        // 401 is handled by the interceptor. Other errors keep the cached user.
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load the pending-request badge count when a session starts.
  useEffect(() => {
    if (token) {
      refreshPendingIncoming();
    } else {
      setPendingIncoming(0);
    }
  }, [token, refreshPendingIncoming]);

  // The API client fires this event on a 401 from a protected request.
  useEffect(() => {
    const handleExpired = (event) => {
      const message =
        event.detail?.message || 'Session expired, please log in again';
      setSessionExpired(true);
      clearSession();
      const currentPath = `${window.location.pathname}${window.location.search}`;
      const onAuthPage =
        window.location.pathname === '/login' ||
        window.location.pathname === '/signup';
      const next =
        !onAuthPage && currentPath !== '/'
          ? `&next=${encodeURIComponent(currentPath)}`
          : '';
      navigate(`/login?expired=1${next}`, { replace: true });
      toast.error(message);
    };
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, [clearSession, navigate]);

  const value = useMemo(
    () => ({
      user,
      token,
      checkingSession,
      pendingIncoming,
      sessionExpired,
      login,
      signup,
      logout,
      refreshPendingIncoming,
      setUser,
    }),
    [
      user,
      token,
      checkingSession,
      pendingIncoming,
      sessionExpired,
      login,
      signup,
      logout,
      refreshPendingIncoming,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
