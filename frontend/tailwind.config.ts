import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        board: {
          50: "#f7f3eb",
          100: "#ece1cf",
          500: "#b7793f",
          700: "#6f4423",
          900: "#2a1a10"
        }
      },
      boxShadow: {
        frame: "0 18px 60px rgba(42, 26, 16, 0.18)"
      }
    }
  },
  plugins: []
} satisfies Config;
