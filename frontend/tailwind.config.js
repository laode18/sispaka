/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class", // Wajib untuk mengaktifkan dark mode manual
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: "#183D32", deep: "#0F2820" },
        sand: { DEFAULT: "#B99A6B", gold: "#C6A46A", light: "#E8D5A5" },
        sage: { DEFAULT: "#78917A", olive: "#A5AE91" },

        ivory: "#F6F5F0",
        softgray: "#F0F1ED",
        text: { primary: "#252B28", secondary: "#727A73" },

        admin: {
          bg: "#F6F7F4",
          card: "#FFFFFF",
          border: "#E6E9E3",
          hover: "#F0F2EE",
        },
        status: {
          success: "#36845B",
          warning: "#D49B42",
          danger: "#C75B55",
          info: "#5282A8",
        },

        // Aliases untuk kompatibilitas
        "heritage-cream": "#F6F5F0",
        "heritage-earth": "#0F2820",
        "heritage-stone": "#727A73",
        "heritage-gold": "#B99A6B",
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', "sans-serif"],
        body: ["Inter", "sans-serif"],
        display: ['"Plus Jakarta Sans"', "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 3px rgba(24, 61, 50, 0.04)",
        card: "0 1px 2px rgba(24, 61, 50, 0.03), 0 1px 3px rgba(24, 61, 50, 0.05)",
        elevated: "0 4px 12px rgba(24, 61, 50, 0.08)",
      },
    },
  },
  plugins: [],
};
