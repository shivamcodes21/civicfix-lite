/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        civic: {
          lightBg: "#F5F8FC",
          darkBg: "#0B1220",
          sidebarDark: "#111D32",
          cardDark: "#16243D",
          primary: "#3985D6",
          primaryDark: "#79B8FF",
          navy: "#0F1E36",
          success: "#16A36A",
          warning: "#F59E0B",
          error: "#EF4444",
        },
      },
    },
  },
  plugins: [],
};
