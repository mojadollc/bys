/** @type {import('tailwindcss').Config} */
// Palette: #FFBE0B · #FB5607 · #FF006E · #8338EC · #3A86FF
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Primary brand — orange #FB5607
        brand: {
          50:  '#fff3ee',
          100: '#ffe4d5',
          200: '#ffc4a0',
          300: '#ff9d6a',
          400: '#fc7235',
          500: '#FB5607', // BYS primary
          600: '#e04400',
          700: '#b83800',
          800: '#8f2d00',
          900: '#6e2400',
          950: '#3d1200',
        },
        // Yellow accent — #FFBE0B
        bys: {
          yellow:  '#FFBE0B',
          orange:  '#FB5607',
          pink:    '#FF006E',
          purple:  '#8338EC',
          blue:    '#3A86FF',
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
        sans:    ['Mona Sans', 'Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
        display: ['Mona Sans', 'Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem' }],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        'brand':      '0 4px 24px -4px rgba(251,86,7,0.4)',
        'brand-yellow': '0 4px 24px -4px rgba(255,190,11,0.4)',
        'brand-pink': '0 4px 24px -4px rgba(255,0,110,0.4)',
        'brand-purple': '0 4px 24px -4px rgba(131,56,236,0.4)',
        'brand-blue': '0 4px 24px -4px rgba(58,134,255,0.4)',
        'card':       '0 2px 16px -2px rgba(0,0,0,0.18)',
        'card-hover': '0 8px 32px -4px rgba(0,0,0,0.28)',
      },
      backgroundImage: {
        'hero-gradient':      'linear-gradient(135deg, #1a0a2e 0%, #0d0d1a 50%, #1a0800 100%)',
        'brand-gradient':     'linear-gradient(135deg, #FFBE0B 0%, #FB5607 50%, #FF006E 100%)',
        'brand-gradient-bar': 'linear-gradient(90deg, #FFBE0B 0%, #FB5607 50%, #FF006E 100%)',
        'purple-gradient':    'linear-gradient(135deg, #8338EC 0%, #3A86FF 100%)',
        'card-gradient':      'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.85) 100%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'pop-in': 'popIn 0.5s cubic-bezier(0.34,1.56,0.64,1) both',
        'confetti-fall': 'confettiFall 2.2s cubic-bezier(0.15,0.55,0.25,1) forwards',
        'winner-glow': 'winnerGlow 700ms ease-in-out 4',
        'pointer-tick': 'pointerTick 90ms ease-in-out infinite alternate',
        'light-chase': 'lightChase 560ms steps(1,end) infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(20px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        popIn: {
          '0%':   { opacity: '0', transform: 'scale(0.72)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        confettiFall: {
          '0%':   { opacity: '0', transform: 'translate3d(0,-1rem,0) rotate(0deg)' },
          '8%':   { opacity: '1' },
          '82%':  { opacity: '1' },
          '100%': { opacity: '0', transform: 'translate3d(var(--drift,60px),110vh,0) rotate(var(--spin,720deg))' },
        },
        winnerGlow: {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(255,190,11,0%)' },
          '50%':     { boxShadow: '0 0 24px 10px rgba(255,190,11,85%)' },
        },
        pointerTick: {
          from: { transform: 'translateX(-50%) rotate(0deg)' },
          to:   { transform: 'translateX(-50%) rotate(12deg)' },
        },
        lightChase: {
          '0%,18%':   { opacity: '1', filter: 'drop-shadow(0 0 9px #FFBE0B)' },
          '19%,100%': { opacity: '0.32', filter: 'drop-shadow(0 0 2px #FFBE0B)' },
        },
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('@tailwindcss/forms'),
  ],
};
