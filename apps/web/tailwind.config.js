/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#fff8f0',
          100: '#ffecd6',
          200: '#ffd4a8',
          300: '#ffb570',
          400: '#ff8c38',
          500: '#f97316', // BYS primary orange
          600: '#ea6c0a',
          700: '#c2570a',
          800: '#9a4510',
          900: '#7c3a10',
          950: '#431c06',
        },
        dark: {
          900: 'var(--dark-900, #0a0a0a)',
          800: 'var(--dark-800, #111111)',
          700: 'var(--dark-700, #1a1a1a)',
          600: 'var(--dark-600, #222222)',
          500: 'var(--dark-500, #2d2d2d)',
          400: 'var(--dark-400, #3d3d3d)',
          300: 'var(--dark-300, #555555)',
          200: 'var(--dark-200, #888888)',
          100: 'var(--dark-100, #aaaaaa)',
        },
      },
      fontFamily: {
        sans:    ['Uber Move', 'system-ui', 'sans-serif'],
        display: ['Uber Move', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem' }],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        'brand': '0 4px 24px -4px rgba(249,115,22,0.35)',
        'card':  '0 2px 16px -2px rgba(0,0,0,0.18)',
        'card-hover': '0 8px 32px -4px rgba(0,0,0,0.28)',
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(135deg, #1e293b 0%, #0f172a 50%, #1c1108 100%)',
        'brand-gradient': 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
        'brand-gradient-bar': 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)',
        'card-gradient': 'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.85) 100%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(20px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('@tailwindcss/forms'),
  ],
};
