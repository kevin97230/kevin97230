/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Vert d'eau — couleur de marque
        eau: {
          50: '#f3faf7', 100: '#e2f3ec', 200: '#c6e7da', 300: '#a3d6c3',
          400: '#7fc4b0', 500: '#5aa992', 600: '#468a77', 700: '#3a6f61',
          800: '#2f574d', 900: '#264840', 950: '#13261f',
        },
        nuit: { 800: '#1a2522', 900: '#121b19', 950: '#0b1210' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        poesie: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
