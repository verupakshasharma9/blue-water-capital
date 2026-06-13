/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          black: '#02040a',
          dark: '#050a18',
          card: '#0b132b',
          cardHover: '#121e41',
          border: '#1c2e5a',
          borderHover: '#2a4484',
          blue: '#0052ff',
          blueLight: '#4785ff',
          cyan: '#00f0ff',
          ice: '#bae6fd',
          neon: '#38bdf8',
          emerald: '#10b981',
          emeraldLight: '#34d399',
          emeraldDark: '#064e3b',
          red: '#ef4444',
          redLight: '#f87171',
          redDark: '#7f1d1d',
          silver: '#cbd5e1',
          muted: '#64748b'
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      backgroundImage: {
        'glow-gradient': 'radial-gradient(circle at 50% 50%, rgba(0, 82, 255, 0.15) 0%, rgba(0, 0, 0, 0) 70%)',
        'cyan-glow': 'radial-gradient(circle at 50% 50%, rgba(0, 240, 255, 0.15) 0%, rgba(0, 0, 0, 0) 70%)',
        'emerald-glow': 'radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.15) 0%, rgba(0, 0, 0, 0) 70%)',
        'red-glow': 'radial-gradient(circle at 50% 50%, rgba(239, 68, 68, 0.15) 0%, rgba(0, 0, 0, 0) 70%)',
      },
      boxShadow: {
        'premium': '0 4px 30px rgba(0, 0, 0, 0.8), inset 0 1px 1px rgba(255, 255, 255, 0.05)',
        'glow-blue': '0 0 20px rgba(0, 82, 255, 0.25)',
        'glow-cyan': '0 0 20px rgba(0, 240, 255, 0.25)',
        'glow-emerald': '0 0 20px rgba(16, 185, 129, 0.25)',
        'glow-red': '0 0 20px rgba(239, 68, 68, 0.25)',
      }
    },
  },
  plugins: [],
}
