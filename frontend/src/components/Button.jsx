import { forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

export function buttonStyles(variant = 'primary', size = 'md', extra = '') {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
  const sizes = {
    sm: 'h-9 px-4 text-[13px]',
    md: 'h-11 px-5 text-sm',
    lg: 'h-12 px-6 text-[15px]',
  };
  const variants = {
    primary:
      'bg-primary text-white shadow-sm hover:bg-primary-dark focus-visible:ring-primary',
    black: 'bg-ink text-white hover:bg-black/85 focus-visible:ring-ink',
    outline:
      'border border-line bg-white text-body hover:border-primary hover:text-primary focus-visible:ring-primary',
    danger:
      'bg-danger text-white hover:bg-red-700 focus-visible:ring-danger',
    dangerOutline:
      'border border-danger/40 bg-white text-danger hover:bg-red-50 focus-visible:ring-danger',
    purple:
      'bg-purple text-white hover:bg-[#4A31BC] focus-visible:ring-purple',
    yellow:
      'bg-yellow text-ink hover:bg-[#DDA300] focus-visible:ring-yellow',
    dark: 'bg-ink text-white hover:bg-[#2A2A2A] focus-visible:ring-ink',
    white: 'bg-white text-primary shadow-sm hover:bg-primary-soft focus-visible:ring-white',
    ghost: 'text-body hover:bg-panel focus-visible:ring-primary',
  };
  return `${base} ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${extra}`.trim();
}

const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    className = '',
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={buttonStyles(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
});

export default Button;
