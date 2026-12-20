/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effcfb',
          100: '#d7f4f1',
          200: '#b3e9e3',
          300: '#7fd7cf',
          400: '#45bfb6',
          500: '#1f9f99',
          600: '#0f7e7b',
          700: '#0f6564',
          800: '#125151',
          900: '#144444',
        },
        clinical: {
          50: '#f0f7ff',
          100: '#e0efff',
          500: '#2563eb',
          600: '#1d4ed8',
          700: '#1e40af',
        },
        store: {
          dark: '#131921',
          nav: '#232f3e',
          canvas: '#eaeded',
          amber: '#febd69',
          amberHover: '#f3a847',
          gold: '#ffd814',
          goldHover: '#f7ca00',
          badge: '#f08804',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        soft: '0 8px 30px rgba(15, 126, 123, 0.08)',
      },
    },
  },
  plugins: [],
};
