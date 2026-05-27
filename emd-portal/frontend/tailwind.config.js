/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#0078d4',
        success: '#107c10',
        warning: '#ff8c00',
        danger: '#d13438',
      },
    },
  },
  plugins: [],
}
