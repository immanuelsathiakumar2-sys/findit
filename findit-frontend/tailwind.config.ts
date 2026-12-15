import type { Config } from 'tailwindcss';

/**
 * Tailwind is wired to CSS variables in src/styles/tokens.css.
 * Supports both Light Mode (:root) and Obsidian Dark Mode (:root[data-theme='dark']).
 */
const c = (v: string) => `rgb(var(${v}) / <alpha-value>)`;

export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: c('--color-bg'),
        surface: c('--color-surface'),
        'surface-2': c('--color-surface-2'),
        border: c('--color-border'),
        ink: c('--color-ink'),
        'ink-muted': c('--color-ink-muted'),
        'ink-subtle': c('--color-ink-subtle'),
        brand: c('--color-brand'),
        'brand-ink': c('--color-brand-ink'),
        'brand-soft': c('--color-brand-soft'),
        accent: c('--color-accent'),
        navy: c('--color-navy'),
        logo: c('--color-logo'),
        success: c('--color-success'),
        warning: c('--color-warning'),
        danger: c('--color-danger'),
        star: c('--color-star'),
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        display: ['var(--font-display)'],
        mono: ['var(--font-mono)'],
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius-md)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        pill: '9999px',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        pop: 'var(--shadow-pop)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'slide-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        scan: { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(400%)' } },
      },
      animation: {
        shimmer: 'shimmer 1.4s infinite',
        'slide-up': 'slide-up .28s cubic-bezier(.2,.8,.2,1)',
        'fade-in': 'fade-in .2s ease-out',
        scan: 'scan 1.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
