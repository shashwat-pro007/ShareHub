const PALETTES = [
  { bg: '#E6F4F1', fg: '#0B5D5A' },
  { bg: '#EDE9FB', fg: '#5B3FD6' },
  { bg: '#FFF3D6', fg: '#B45309' },
  { bg: '#FCE7F3', fg: '#BE185D' },
  { bg: '#E0F2FE', fg: '#0369A1' },
  { bg: '#ECFCCB', fg: '#4D7C0F' },
];

function initialsOf(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function paletteFor(name) {
  const text = String(name || '');
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash + text.charCodeAt(i)) % PALETTES.length;
  }
  return PALETTES[hash];
}

export default function Avatar({ name, size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
  };
  const palette = paletteFor(name);
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${sizes[size] || sizes.md} ${className}`}
      style={{ backgroundColor: palette.bg, color: palette.fg }}
    >
      {initialsOf(name)}
    </span>
  );
}
