/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#19241f',
        muted: '#77817b',
        canvas: '#f7f8f6',
        leaf: '#236e53',
        mint: '#e7f2eb',
        line: '#e7eae6',
      },
      boxShadow: {
        card: '0 12px 35px rgba(25, 36, 31, 0.045)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
