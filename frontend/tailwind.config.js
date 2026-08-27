/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // We disable Tailwind's default dark mode strategy — theme switching is 
  // handled entirely via CSS variables on [data-theme] so the single source 
  // of truth for color lives in index.css, not scattered dark: utilities.
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    // Override Tailwind's defaults to point at our CSS variables
    fontFamily: {
      serif:  ['Source Serif 4', 'Georgia', 'serif'],
      sans:   ['IBM Plex Sans', 'system-ui', 'sans-serif'],
      mono:   ['IBM Plex Mono', 'Consolas', 'monospace'],
    },
    // Intentional type scale — names map to our own semantic scale
    fontSize: {
      'xs':   ['0.6875rem', { lineHeight: '1.1rem', letterSpacing: '0.02em' }],  // 11px — mono tags
      'sm':   ['0.8125rem', { lineHeight: '1.25rem', letterSpacing: '0.01em' }], // 13px — captions, labels
      'base': ['0.9375rem', { lineHeight: '1.5rem'  }],                          // 15px — body
      'md':   ['1.0625rem', { lineHeight: '1.625rem' }],                         // 17px — slightly larger body
      'lg':   ['1.1875rem', { lineHeight: '1.75rem' }],                          // 19px — sub-headings
      'xl':   ['1.375rem',  { lineHeight: '1.875rem' }],                         // 22px — section headings
      '2xl':  ['1.625rem',  { lineHeight: '2.125rem' }],                         // 26px — page sub-titles
      '3xl':  ['2rem',      { lineHeight: '2.5rem'  }],                          // 32px — page titles
      '4xl':  ['2.5rem',    { lineHeight: '3rem'    }],                          // 40px — display
    },
    borderRadius: {
      // Near-zero radius everywhere — sharp, ledger-like precision
      'none': '0px',
      'sm':   '1px',
      DEFAULT: '2px',
      'md':   '2px',
      'lg':   '2px',
      'full': '9999px', // still allow for avatars if needed
    },
    extend: {
      colors: {
        // Semantic color aliases pointing at CSS variables
        bg:               'var(--bg)',
        surface:          'var(--surface)',
        ink:              'var(--ink)',
        'ink-muted':      'var(--ink-muted)',
        'accent-confirmed': 'var(--accent-confirmed)',
        'accent-pending': 'var(--accent-pending)',
        'accent-admin':   'var(--accent-admin)',
        border:           'var(--border)',
      },
      borderColor: {
        DEFAULT: 'var(--border)',
      },
      spacing: {
        // Precise, intentional spacing grid (4px base)
        '0.5': '2px',
        '1':   '4px',
        '1.5': '6px',
        '2':   '8px',
        '3':   '12px',
        '4':   '16px',
        '5':   '20px',
        '6':   '24px',
        '8':   '32px',
        '10':  '40px',
        '12':  '48px',
        '14':  '56px',
        '16':  '64px',
        '20':  '80px',
        '24':  '96px',
      },
      boxShadow: {
        // Avoid drop shadows as primary depth — use only where necessary
        'none': 'none',
        'inset-border': 'inset 0 0 0 1px var(--border)',
      },
    },
  },
  plugins: [],
}
