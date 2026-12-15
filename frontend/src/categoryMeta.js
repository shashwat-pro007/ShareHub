import {
  BookOpen,
  Calculator,
  Camera,
  CookingPot,
  Headphones,
  Package,
  Trophy,
  Wrench,
} from 'lucide-react';

export const CATEGORY_META = {
  Books: {
    icon: BookOpen,
    bg: '#E6F4F1',
    fg: '#0B5D5A',
    light: '#F2FAF8',
  },
  Tools: {
    icon: Wrench,
    bg: '#E0F2FE',
    fg: '#0369A1',
    light: '#F0F9FF',
  },
  Sports: {
    icon: Trophy,
    bg: '#EDE9FB',
    fg: '#5B3FD6',
    light: '#F6F4FE',
  },
  Electronics: {
    icon: Headphones,
    bg: '#FCE7F3',
    fg: '#BE185D',
    light: '#FDF2F8',
  },
  Calculators: {
    icon: Calculator,
    bg: '#FFF3D6',
    fg: '#B45309',
    light: '#FFFBEB',
  },
  Cameras: {
    icon: Camera,
    bg: '#FFEDD5',
    fg: '#C2410C',
    light: '#FFF7ED',
  },
  Kitchen: {
    icon: CookingPot,
    bg: '#ECFCCB',
    fg: '#4D7C0F',
    light: '#F7FEE7',
  },
  Others: {
    icon: Package,
    bg: '#F3F4F6',
    fg: '#374151',
    light: '#F9FAFB',
  },
};

export const CATEGORIES = Object.keys(CATEGORY_META);

export function getCategoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.Others;
}
