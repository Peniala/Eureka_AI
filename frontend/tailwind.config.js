/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#0d0d0f',
        surface: '#16161a',
        surfaceHover: '#1e1e24',
        border: '#2a2a35',
        muted: '#6b7280',
        text: '#e8e8f0',
        textDim: '#9999aa',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}