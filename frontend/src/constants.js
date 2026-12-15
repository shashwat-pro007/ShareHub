export const API_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export const TOKEN_KEY = 'sharehub_token';
export const USER_KEY = 'sharehub_user';
export const COMMUNITY_KEY = 'sharehub_community';

export const COMMUNITIES = [
  'Greenwood College',
  'Maple Hostel',
  'Sunrise Society',
];

export const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];

export { CATEGORIES } from './categoryMeta';

export const PAGE_SIZE = 12;

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'title', label: 'Title (A-Z)' },
];

export const POPULAR_SEARCHES = [
  { label: 'Calculator', query: 'Calculator' },
  { label: 'Drill', query: 'Drill' },
  { label: 'Cricket Bat', query: 'Cricket Bat' },
  { label: 'Textbooks', query: 'Textbook' },
];

export const STATUS_META = {
  PENDING: {
    label: 'Pending',
    bg: '#FEF3C7',
    text: '#B45309',
    dot: '#F59E0B',
  },
  APPROVED: {
    label: 'Approved',
    bg: '#E6F4F1',
    text: '#0B5D5A',
    dot: '#0B5D5A',
  },
  BORROWED: {
    label: 'Borrowed',
    bg: '#EDE9FB',
    text: '#5B3FD6',
    dot: '#5B3FD6',
  },
  RETURNED: {
    label: 'Returned',
    bg: '#DCFCE7',
    text: '#15803D',
    dot: '#16A34A',
  },
  REJECTED: {
    label: 'Rejected',
    bg: '#F3F4F6',
    text: '#6B7280',
    dot: '#6B7280',
  },
  CANCELLED: {
    label: 'Cancelled',
    bg: '#F3F4F6',
    text: '#6B7280',
    dot: '#6B7280',
  },
  OVERDUE: {
    label: 'Overdue',
    bg: '#FEE2E2',
    text: '#DC2626',
    dot: '#DC2626',
  },
};

export const ACTIVE_STATUSES = ['PENDING', 'APPROVED', 'BORROWED', 'OVERDUE'];
export const PAST_STATUSES = ['RETURNED', 'REJECTED', 'CANCELLED'];

export function getCommunityOptions(extra) {
  const all = [...COMMUNITIES];
  if (extra && !all.includes(extra)) all.push(extra);
  return all;
}

export function safeNextPath(value, fallback = '/') {
  if (!value || typeof value !== 'string') return fallback;
  if (!value.startsWith('/') || value.startsWith('//')) return fallback;
  return value;
}
