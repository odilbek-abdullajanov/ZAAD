/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        soft: {
          bg: '#FDFCF8',
          sage: '#E8EFE8',
          lavender: '#EFEDF4',
          coral: '#FFB7B2',
          peach: '#FFE4E1',
          stone: '#292524',
          muted: '#78716C',
        },
      },
      fontFamily: {
        outfit: ['"Outfit"', 'sans-serif'],
        reenie: ['"Reenie Beanie"', 'cursive'],
        sans: ['"Outfit"', 'sans-serif'],
      },
      boxShadow: {
        'soft-sm': '0 2px 10px -1px rgba(0, 0, 0, 0.04)',
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
        'soft-lg': '0 10px 30px -4px rgba(0, 0, 0, 0.06)',
        'soft-xl': '0 20px 40px -6px rgba(0, 0, 0, 0.07)',
        'coral-glow': '0 0 25px rgba(255, 183, 178, 0.45)',
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
        '5xl': '2.5rem',
        '6xl': '3rem',
      },
      animation: {
        'float-slow': 'floatSlow 6s ease-in-out infinite',
        'float-delayed': 'floatSlow 7s ease-in-out 2s infinite',
        'pulse-soft': 'pulseSoft 3s ease-in-out infinite',
        'reveal': 'revealOnScroll 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        pulseSoft: {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.05)', opacity: '0.9' },
        },
        revealOnScroll: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
