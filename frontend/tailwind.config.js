/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        voxera: {
          navy: '#0f172a',
          charcoal: '#1e293b',
          blue: '#3b82f6',
          violet: '#8b5cf6',
          'blue-light': '#60a5fa',
          'violet-light': '#a78bfa',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}