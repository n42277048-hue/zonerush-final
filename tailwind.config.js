/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cosmic: {
          start: '#1a0a2e',
          mid: '#2d1255',
          end: '#4a1d96',
        },
        neon: {
          green: '#39FF14',
          greenDim: '#2bcc0f',
          red: '#ff073a',
          redDim: '#cc052e',
          amber: '#ffb300',
        },
      },
      fontFamily: {
        display: ['"Orbitron"', 'system-ui', 'sans-serif'],
        sans: ['"Rajdhani"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        neonGreen: '0 0 8px rgba(57,255,20,0.6), 0 0 24px rgba(57,255,20,0.35)',
        neonRed: '0 0 8px rgba(255,7,58,0.6), 0 0 24px rgba(255,7,58,0.35)',
        neonAmber: '0 0 8px rgba(255,179,0,0.6), 0 0 24px rgba(255,179,0,0.35)',
        glass: '0 8px 32px rgba(0,0,0,0.45)',
      },
      animation: {
        'pulse-slow': 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite',
        'glitch': 'glitch 0.3s infinite',
        'float-slow': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        glitch: {
          '0%,100%': { transform: 'translate(0)', textShadow: '0 0 4px #ff073a' },
          '25%': { transform: 'translate(-2px,2px)', textShadow: '-2px 0 #39FF14, 2px 0 #ff073a' },
          '50%': { transform: 'translate(2px,-2px)', textShadow: '2px 0 #39FF14, -2px 0 #ff073a' },
          '75%': { transform: 'translate(-1px,-1px)', textShadow: '-1px 0 #ff073a, 1px 0 #39FF14' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
