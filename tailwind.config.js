/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: '#0a0a0a',
        surface: '#151515',
        surface2: '#1c1c1c',
        ink: '#f5f5f4',
        gold: '#c9a961',
      },
    },
  },
  plugins: [],
}
