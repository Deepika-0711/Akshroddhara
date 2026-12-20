/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        parchment: {
          25: '#FDFCF9',
          50: '#FAF7F2',
          100: '#F5EFEB',
          200: '#ECE4DA',
          300: '#DFD3C3',
          400: '#C7B7A3',
          500: '#A89781',
        },
        forest: {
          50: '#F1F6F3',
          100: '#E0EDE6',
          200: '#C3DCCF',
          500: '#2E7155',
          600: '#235842',
          700: '#1A4332',
          800: '#143426',
          900: '#0E241A',
          950: '#07150F',
        },
        gold: {
          50: '#FCFBF6',
          100: '#F8F3E8',
          200: '#EFE3CA',
          300: '#E2CDA2',
          400: '#D4B677',
          500: '#C5A059',
          600: '#AF8840',
          700: '#8E6B2C',
          800: '#6D5120',
          900: '#4C3714',
        },
        charcoal: {
          900: '#191C1E',
          850: '#212528',
          800: '#2B3136',
          700: '#3F474E',
          600: '#58626C',
          500: '#75808B',
          400: '#9BA3AC',
          300: '#C2C9D0',
        }
      },
      fontFamily: {
        serif: ['"Noto Serif Kannada"', '"Cinzel"', 'Georgia', 'serif'],
        kannada: ['"Noto Serif Kannada"', '"Anek Kannada"', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'parchment': '0 4px 20px -2px rgba(26, 30, 32, 0.05), 0 2px 6px -1px rgba(26, 30, 32, 0.03)',
        'parchment-lg': '0 12px 36px -4px rgba(26, 30, 32, 0.08), 0 4px 12px -2px rgba(26, 30, 32, 0.04)',
        'gold-glow': '0 0 25px -5px rgba(197, 160, 89, 0.25)',
      }
    },
  },
  plugins: [],
}
