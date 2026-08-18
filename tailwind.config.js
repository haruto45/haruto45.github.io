/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        quantum: {
          dark: '#0a0d14',
          panel: '#121824',
          border: '#1f293d',
          accent: '#38bdf8',
          xerror: '#f43f5e',
          zerror: '#06b6d4',
          stabilizerX: '#3b82f6',
          stabilizerZ: '#10b981',
          dataQubit: '#94a3b8',
        }
      },
      fontFamily: {
        mono: ['Fira Code', 'JetBrains Mono', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
