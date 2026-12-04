/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#10263f",
        accent: "#e5863b",
        mist: "#f4f7fa"
      }
    }
  },
  plugins: []
};
