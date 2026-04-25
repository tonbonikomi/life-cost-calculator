import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Inter",
          "Hiragino Sans",
          "Hiragino Kaku Gothic ProN",
          "Noto Sans JP",
          "Meiryo",
          "sans-serif",
        ],
      },
      colors: {
        ink: "#111827",
        subtle: "#6b7280",
        line: "#e5e7eb",
        accent: "#0f172a",
      },
    },
  },
  plugins: [],
};

export default config;
