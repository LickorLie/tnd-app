/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        cream: 'var(--bg)', paper: 'var(--surface)', raised: 'var(--surface-raised)', 'paper-hover': 'var(--surface-hover)',
        sand: 'var(--line)', 'sand-strong': 'var(--line-strong)', ink: 'var(--text)', muted: 'var(--muted)',
        rouge: 'var(--accent)', 'rouge-hover': 'var(--accent-hover)', 'rouge-pressed': 'var(--accent-pressed)', 'rouge-ink': 'var(--on-accent)',
        'rouge-display': 'var(--accent-display)', 'rouge-text': 'var(--accent-text)',
        blush: 'var(--accent-soft)', 'on-soft': 'var(--on-soft)', focus: 'var(--focus)', ok: 'var(--ok)',
        'lvl-1': 'var(--level-1)', 'lvl-2': 'var(--level-2)', 'lvl-3': 'var(--level-3)', 'lvl-4': 'var(--level-4)', 'lvl-5': 'var(--level-5)', 'lvl-track': 'var(--level-track)',
        'sponsor-bg': 'var(--sponsor-bg)', 'sponsor-text': 'var(--sponsor-text)', 'sponsor-muted': 'var(--sponsor-muted)', 'sponsor-line': 'var(--sponsor-line)',
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: { card: 'var(--r-card)', btn: 'var(--r-btn)', field: 'var(--r-field)' },
      boxShadow: { card: 'var(--shadow-card)', sheet: 'var(--shadow-sheet)', glow: 'var(--card-glow)', lift: 'var(--hover-lift)' },
    },
  },
  plugins: [],
};
