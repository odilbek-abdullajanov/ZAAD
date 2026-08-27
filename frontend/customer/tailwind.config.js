/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: 'rgb(var(--brand-rgb, 99 102 241) / 0.06)',
          100: 'rgb(var(--brand-rgb, 99 102 241) / 0.12)',
          200: 'rgb(var(--brand-rgb, 99 102 241) / 0.2)',
          300: 'rgb(var(--brand-rgb, 99 102 241) / 0.4)',
          400: 'rgb(var(--brand-rgb, 99 102 241) / 0.75)',
          500: 'rgb(var(--brand-rgb, 99 102 241) / <alpha-value>)',
          600: 'rgb(var(--brand-rgb, 99 102 241) / <alpha-value>)',
          700: 'rgb(var(--brand-rgb, 99 102 241) / <alpha-value>)',
          800: 'rgb(var(--brand-rgb, 99 102 241) / <alpha-value>)',
          900: 'rgb(var(--brand-rgb, 99 102 241) / <alpha-value>)',
        },
        accent: {
          50: 'rgb(var(--accent-rgb, 245 158 11) / 0.06)',
          100: 'rgb(var(--accent-rgb, 245 158 11) / 0.12)',
          500: 'rgb(var(--accent-rgb, 245 158 11) / <alpha-value>)',
          600: 'rgb(var(--accent-rgb, 245 158 11) / <alpha-value>)',
          700: 'rgb(var(--accent-rgb, 245 158 11) / <alpha-value>)',
        },
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
}
