/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#07090e',
          900: '#0b101b',
          850: '#101726',
          800: '#161f33'
        },
        telemetry: {
          cyan: '#00f2fe',
          purple: '#a855f7',
          emerald: '#10b981',
          amber: '#f59e0b',
          rose: '#f43f5e'
        }
      },
      fontFamily: {
        sans: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace']
      },
      boxShadow: {
        'glow-cyan': '0 0 24px rgba(0, 242, 254, 0.25)',
        'glow-purple': '0 0 24px rgba(168, 85, 247, 0.28)'
      }
    },
  },
  plugins: [],
};
