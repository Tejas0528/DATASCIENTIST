/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#4F46E5",
          50: "#EEF2FF",
          100: "#E0E7FF",
          500: "#6366F1",
          600: "#4F46E5",
          700: "#4338CA",
        },
        secondary: "#6366F1",
        accent: "#06B6D4",
        surface: {
          light: "#FFFFFF",
          dark: "#0F172A",
        },
        background: {
          light: "#F8FAFC",
          dark: "#020617",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 20px -2px rgba(15, 23, 42, 0.06)",
        glow: "0 0 25px rgba(79, 70, 229, 0.25)",
      },
    },
  },
  plugins: [],
};
