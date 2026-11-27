/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
    './views/**/*.{js,ts,jsx,tsx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: '0.75rem',
        sm: '1rem',
        lg: '1.5rem',
      },
      screens: {
        sm: '540px',
        md: '720px',
        lg: '960px',
        xl: '1140px',
        '2xl': '1320px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['Satoshi', 'Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#5750F1',
          hover: '#463FD9',
          light: '#E1E0FF',
          subtle: '#F2F1FF',
        },
        stroke: {
          DEFAULT: '#E6EBF1',
          dark: '#27303E',
        },
        dark: {
          DEFAULT: '#111928',
          2: '#1F2A37',
          3: '#374151',
          4: '#4B5563',
          5: '#6B7280',
          6: '#9CA3AF',
          bg: '#020D1A',
          card: '#122031',
        },
        gray: {
          1: '#F7F9FC',
          2: '#F3F4F6',
          3: '#E5E7EB',
          4: '#D1D5DB',
          5: '#9CA3AF',
          6: '#6B7280',
          7: '#374151',
          dark: '#122031',
        },
        green: {
          DEFAULT: '#22AD5C',
          light: '#E8F8EF',
        },
        red: {
          DEFAULT: '#F23030',
          light: '#FEEBEB',
        },
        amber: {
          DEFAULT: '#F59E0B',
        },
        palette: {
          primary: '#5750F1',
          'primary-hover': '#463FD9',
          secondary: '#4a4c5a',
          card: '#fcfdff',
          fill: '#f3f4f5',
          mute: '#6b7280',
          base: '#424750',
          side: '#ffffff',
        },
      },
      boxShadow: {
        1: '0px 1px 2px 0px rgba(16, 24, 40, 0.05)',
        card: '0px 1px 3px 0px rgba(16, 24, 40, 0.06), 0px 1px 2px 0px rgba(16, 24, 40, 0.04)',
        'card-2': '0px 8px 24px -4px rgba(16, 24, 40, 0.08), 0px 2px 6px -1px rgba(16, 24, 40, 0.04)',
        dropdown: '0px 10px 30px -5px rgba(16, 24, 40, 0.12)',
      },
    },
  },
  plugins: [],
};
