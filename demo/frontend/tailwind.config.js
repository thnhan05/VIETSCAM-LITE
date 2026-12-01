/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          teal: '#0F766E', // Deep Pine Teal
          'teal-light': '#14B8A6',
          'teal-dark': '#115E59',
          indigo: '#0B1F3A', // Midnight Navy Ink
          violet: '#0D9488',
          cyan: '#0891B2',
        },
        dark: {
          bg: '#FAF8F5',
          card: '#FFFFFF',
          surface: '#F4F1EA',
          border: '#E6E0D6',
        },
        safe: {
          DEFAULT: '#059669',
          light: '#10B981',
        },
        warning: {
          DEFAULT: '#D97706',
          light: '#F59E0B',
        },
        alert: {
          DEFAULT: '#DC2626',
          light: '#EF4444',
          dark: '#B91C1C',
        },
      },
      fontFamily: {
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'pulse-alert': 'pulse-alert 1.5s ease-in-out infinite',
        'slide-down': 'slide-down 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in': 'fade-in 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        'pulse-alert': {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(220, 38, 38, 0.35)' },
          '50%': { opacity: '0.92', boxShadow: '0 0 18px 6px rgba(220, 38, 38, 0.16)' },
        },
        'slide-down': {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
