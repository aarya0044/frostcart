/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#050F26', 900: '#0A1B3D', 800: '#102A5C', 700: '#183A7A', 600: '#24508F' },
        ice: { 50: '#F4F9FF', 100: '#E6F1FF', 200: '#CCE3FF', 300: '#9CCBFF', 400: '#68AEFA', 500: '#3D8FF0', 600: '#2272D6' },
        mint: { 50: '#ECFDF5', 100: '#D1FAE5', 400: '#34D399', 500: '#10B981', 600: '#059669', 700: '#047857' },
      },
      boxShadow: { card: '0 4px 24px -8px rgba(10,27,61,0.12)' },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
};
