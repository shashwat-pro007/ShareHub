/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#0B5D5A',
          dark: '#06403E',
          soft: '#E6F4F1',
        },
        lavender: '#EDE9FB',
        purple: '#5B3FD6',
        cream: '#FFF3D6',
        yellow: '#F5B400',
        ink: '#111111',
        panel: '#F3F4F6',
        body: '#1F2937',
        muted: '#6B7280',
        line: '#E5E7EB',
        success: '#16A34A',
        danger: '#DC2626',
        amber: '#F59E0B',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        container: '1200px',
      },
      borderRadius: {
        card: '16px',
        panel: '24px',
        hero: '32px',
      },
      boxShadow: {
        card: '0 2px 12px rgba(0, 0, 0, 0.08)',
        cardHover: '0 12px 28px rgba(11, 93, 90, 0.14)',
        soft: '0 8px 30px rgba(17, 24, 39, 0.08)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-600px 0' },
          '100%': { backgroundPosition: '600px 0' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        fadeIn: 'fadeIn 0.25s ease-out both',
      },
    },
  },
  plugins: [],
};
