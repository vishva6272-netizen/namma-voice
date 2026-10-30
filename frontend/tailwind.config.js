/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#183B35',
          dark: '#112925',
          light: '#23534B',
        },
        navy: {
          DEFAULT: '#172A3A',
          dark: '#0E1A24',
          light: '#244057',
        },
        teal: {
          DEFAULT: '#5E8B80',
          dark: '#486B63',
          light: '#7AA39A',
        },
        sage: {
          DEFAULT: '#E5EEE8',
          light: '#F0F5F2',
          dark: '#C8DBD0',
        },
        warm: {
          DEFAULT: '#F7F7F2',
          card: '#FFFFFF',
        },
        muted: '#697780',
        bordercol: '#DDE4DF',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

