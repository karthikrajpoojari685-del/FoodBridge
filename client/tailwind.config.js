/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#F1F8F4',
          100: '#DDF0E4',
          200: '#BCE0CB',
          300: '#8CC9A7',
          400: '#55AC7F',
          500: '#2D6A4F',
          600: '#1B4332',
          700: '#143527',
          800: '#0E261C',
          900: '#081912'
        },
        accent: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C'
        }
      }
    }
  },
  plugins: []
};
