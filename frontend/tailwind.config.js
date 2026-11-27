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
      colors: {
        primary: {
          DEFAULT: '#0d6efd',
          hover: '#0b5ed7',
          light: '#cfe2ff',
          subtle: '#e7f1ff',
        },
        palette: {
          primary: '#1dbfaf',
          'primary-hover': '#17a395',
          secondary: '#4a4c5a',
          card: '#fcfdff',
          fill: '#f3f4f5',
          mute: '#6b7280',
          base: '#424750',
          side: '#ffffff',
        },
      },
    },
  },
  plugins: [],
};
