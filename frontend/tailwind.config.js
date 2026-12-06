/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Public palette
        forest: {
          DEFAULT: "#183D32",
          deep: "#0F2820", // Disarankan menggunakan ini agar kontras dengan sand/ivory lebih baik
        },
        sage: { DEFAULT: "#78917A", olive: "#A5AE91" },
        sand: { DEFAULT: "#B99A6B", gold: "#C6A46A" },
        ivory: "#F6F5F0",
        softgray: "#F0F1ED",
        text: { primary: "#252B28", secondary: "#727A73" },

        // Admin palette
        admin: {
          bg: "#F6F7F4",
          card: "#FFFFFF",
          border: "#E6E9E3",
          sidebar: "#183D32",
          hover: "#F0F2EE",
        },
        status: {
          success: "#36845B",
          warning: "#D49B42",
          danger: "#C75B55",
          info: "#5282A8",
        },

        // ✅ ALIASES: Memetakan class lama ke palet resmi agar tidak ada lagi teks putih di background transparan
        "heritage-cream": "#F6F5F0", // -> ivory
        "heritage-earth": "#0F2820", // -> forest-deep
        "heritage-stone": "#727A73", // -> text-secondary
        "heritage-gold": "#B99A6B", // -> sand
      },
      fontFamily: {
        heading: ['"Plus Jakarta Sans"', "sans-serif"],
        body: ["Inter", "sans-serif"],
        // ✅ ALIAS: Memetakan font-display ke font-heading
        display: ['"Plus Jakarta Sans"', "sans-serif"],
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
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
