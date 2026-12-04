/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Bleu pétrole — couleur de marque du Centre TEORA
        eau: {
          50: '#eef5f5', 100: '#d8e9ea', 200: '#b1d3d5', 300: '#84b7bb', 400: '#55959b',
          500: '#2f7279', 600: '#255d64', 700: '#1f4f57', 800: '#1b4248', 900: '#17363c', 950: '#0d2226',
        },
        // Or du logo
        or: {
          100: '#f6edd8', 200: '#ecdab0', 300: '#e2c98f', 400: '#d6b673', 500: '#c9a45c',
          600: '#ad8844', 700: '#8a6b35', 800: '#6b532a',
        },
        nuit: { 800: '#1a4148', 900: '#133238', 950: '#0c252a' },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        poesie: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
