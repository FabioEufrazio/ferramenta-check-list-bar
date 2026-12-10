/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paperbg: '#F6F5F2',
        sheetborder: '#E2E0D8',
        inkmain: '#141413',
        inkmuted: '#5C5B57',
        accent: {
          DEFAULT: '#B45309',
          hover: '#92400E',
          soft: '#FEF3C7',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
