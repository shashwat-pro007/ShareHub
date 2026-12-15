import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { COMMUNITY_KEY } from '../constants';
import { useAuth } from './AuthContext';

const CommunityContext = createContext(null);

export function CommunityProvider({ children }) {
  const { user } = useAuth();
  const [community, setCommunityState] = useState(() => {
    const stored = localStorage.getItem(COMMUNITY_KEY);
    if (stored === null) return '';
    return stored === 'all' ? '' : stored;
  });

  // First visit after login: default to the member's own community.
  useEffect(() => {
    const stored = localStorage.getItem(COMMUNITY_KEY);
    if (stored !== null) return;
    setCommunityState(user ? user.community : '');
  }, [user]);

  const setCommunity = useCallback((value) => {
    const next = value || '';
    setCommunityState(next);
    localStorage.setItem(COMMUNITY_KEY, next === '' ? 'all' : next);
  }, []);

  const value = useMemo(
    () => ({ community, setCommunity }),
    [community, setCommunity],
  );

  return (
    <CommunityContext.Provider value={value}>
      {children}
    </CommunityContext.Provider>
  );
}

export function useCommunity() {
  const context = useContext(CommunityContext);
  if (!context) {
    throw new Error('useCommunity must be used inside CommunityProvider');
  }
  return context;
}
