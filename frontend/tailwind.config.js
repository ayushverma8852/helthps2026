/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F7F2',
        surface: '#FFFFFF',
        subtle: '#EFEFE8',
        line: {
          DEFAULT: '#E0E2D9',
          strong: '#C9CCC0',
        },
        ink: {
          DEFAULT: '#12211B',
          secondary: '#43524C',
          muted: '#66746E',
        },
        brand: {
          50: '#EDF4F0',
          100: '#DCEBE4',
          200: '#B5D5C8',
          300: '#77B39C',
          400: '#3A8B6C',
          500: '#146D4D',
          600: '#06583B',
          700: '#02462E',
          800: '#023B27',
          900: '#012E1E',
        },
        accent: {
          DEFAULT: '#FEC700',
          hover: '#E8B500',
          soft: '#FFF6CC',
          border: '#EDD46A',
        },
        clinical: {
          50: '#EFF4F1',
          100: '#DCE8E2',
          500: '#2E6651',
          600: '#1F513E',
          700: '#153D2E',
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"Noto Sans Devanagari"', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Newsreader', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(2, 70, 46, 0.04)',
        pop: '0 8px 24px rgba(18, 33, 27, 0.12)',
      },
    },
  },
  plugins: [],
};
