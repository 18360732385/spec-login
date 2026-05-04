import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#E8F3FF",
          100: "#D7EAFF",
          200: "#B3D2FF",
          300: "#8FBAFF",
          400: "#5E91FF",
          500: "#3974FF",
          600: "#165DFF",
          700: "#0E42B3",
          800: "#092C77",
          900: "#05173D",
        },
        ink: {
          DEFAULT: "#0A1B39",
          muted: "#4E5969",
          soft: "#86909C",
          line: "#E5E6EB",
        },
        panel: {
          DEFAULT: "#E2F0FF",
          soft: "#F2F8FF",
        },
        danger: "#F53F3F",
        success: "#00B42A",
      },
      fontFamily: {
        sans: [
          "PingFang SC",
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Microsoft YaHei",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      fontSize: {
        "display-lg": ["36px", { lineHeight: "44px", fontWeight: "500" }],
      },
      borderRadius: {
        DEFAULT: "6px",
        md: "6px",
        lg: "10px",
      },
      backgroundImage: {
        "auth-page":
          "linear-gradient(93deg, rgba(226, 240, 255, 1) 0%, rgba(255, 255, 255, 1) 100%)",
        "brand-soft":
          "linear-gradient(77deg, rgba(115, 174, 255, 0.55) 10%, rgba(115, 174, 255, 1) 97%)",
        "brand-deep":
          "linear-gradient(221deg, rgba(83, 156, 255, 1) 0%, rgba(160, 200, 255, 1) 100%)",
        "panel-fade":
          "linear-gradient(180deg, rgba(215, 234, 255, 1) 0%, rgba(198, 223, 251, 0) 88%)",
      },
      boxShadow: {
        card: "0 8px 24px rgba(22, 93, 255, 0.08)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 180ms ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
