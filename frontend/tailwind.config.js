/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  '#e8f2fd',
          100: '#c5dbf9',
          200: '#a3c4f5',
          300: '#6fa3ee',
          400: '#4a90d9',
          500: '#1a6bcc',
          600: '#1558b0',
          700: '#104090',
          800: '#0c3070',
          900: '#081f50',
        },
      },
      animation: {
        'spin-slow': 'spin 3s linear infinite',
        'bounce-sm': 'bounce 1s ease infinite',
        'fade-in': 'fadeIn 0.3s ease',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      boxShadow: {
        'brand': '0 4px 14px 0 rgba(26, 107, 204, 0.25)',
        'card':  '0 1px 3px 0 rgba(0,0,0,0.06), 0 1px 2px -1px rgba(0,0,0,0.06)',
      },
    },
  },
  plugins: [],
}
