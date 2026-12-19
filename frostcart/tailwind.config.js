/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Forest & Sage. navy/ice/mint/sun are kept as names so existing classes follow the new palette.
        navy: { 950: '#01472e', 900: '#01472e', 800: '#0a5a3b', 700: '#1c6b4a', 600: '#2f7d5c' },
        ice: { 50: '#f4f6e4', 100: '#e9edc9', 200: '#ccd5ae', 300: '#b9c598', 400: '#a3b18a', 500: '#3f7a58', 600: '#01472e' },
        mint: { 50: '#eef3df', 100: '#dfe8c4', 400: '#7fa285', 500: '#3f7a58', 600: '#2f6a49', 700: '#01472e' },
        forest: '#01472e', sage: '#ccd5ae', olive: '#e9edc9', cream: '#fefae0', moss: '#a3b18a',
        sun: { 100: '#fefae0', 400: '#ccd5ae', 500: '#b9c598', 700: '#01472e' },
      },
      borderRadius: { xl: '1rem', '2xl': '1.5rem', '3xl': '2.5rem' },
      boxShadow: { card: '0 10px 30px -12px rgba(1,71,46,0.22)' },
      fontFamily: { display: ['Anton', 'Impact', 'sans-serif'], sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
};
