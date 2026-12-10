import type { Config } from "tailwindcss";

/**
 * Drizz Solar design tokens.
 * brand = teal #0A7C6E, sun = amber #F59E0B, flare = orange #FF6B35, paper = #FAFAFA.
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#E9F8F5",
          100: "#CBF0E9",
          200: "#98E1D4",
          300: "#5FCCB9",
          400: "#29B29D",
          500: "#0A7C6E",
          600: "#096E62",
          700: "#0A5A51",
          800: "#0B4A43",
          900: "#0A3B35",
          950: "#052622",
        },
        sun: {
          50: "#FFF9EB",
          100: "#FFF0C7",
          200: "#FFDE8A",
          300: "#FDC94E",
          400: "#FBB724",
          500: "#F59E0B",
          600: "#D98205",
          700: "#B46505",
          800: "#8F4E08",
          900: "#743F0A",
        },
        flare: {
          300: "#FFA07A",
          400: "#FF8558",
          500: "#FF6B35",
          600: "#E85221",
          700: "#C23F14",
        },
        paper: "#FAFAFA",
        canvas: "#FFFFFF",
        mist: "#F2F6F5",
        ink: "#0B1413",
        muted: "#5A6A67",
        line: "#E6ECEA",
      },
      fontFamily: {
        sans: ["Manrope Variable", "Manrope", "system-ui", "sans-serif"],
        display: ["Geist Variable", "Geist", "Manrope Variable", "sans-serif"],
      },
      letterSpacing: {
        display: "-0.05em",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.75rem",
      },
      boxShadow: {
        lift: "0 26px 70px -34px rgba(5, 38, 34, 0.45)",
        soft: "0 10px 32px -22px rgba(5, 38, 34, 0.4)",
        glow: "0 20px 60px -22px rgba(245, 158, 11, 0.55)",
        teal: "0 18px 44px -24px rgba(10, 124, 110, 0.6)",
      },
      backgroundImage: {
        "sun-rise": "linear-gradient(120deg, #F59E0B 0%, #FF6B35 100%)",
        "teal-deep": "linear-gradient(160deg, #0A3B35 0%, #052622 100%)",
        "brand-fade": "linear-gradient(140deg, #0A7C6E 0%, #0A3B35 100%)",
      },
      keyframes: {
        shimmer: { "100%": { transform: "translateX(100%)" } },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-12px)" },
        },
        pulseRing: {
          "0%": { transform: "scale(0.9)", opacity: "0.6" },
          "70%": { transform: "scale(1.5)", opacity: "0" },
          "100%": { opacity: "0" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        blob: {
          "0%,100%": { transform: "translate(0,0) scale(1)" },
          "33%": { transform: "translate(24px,-18px) scale(1.08)" },
          "66%": { transform: "translate(-18px,14px) scale(0.95)" },
        },
        shine: {
          "0%": { transform: "translateX(-120%) skewX(-18deg)" },
          "100%": { transform: "translateX(220%) skewX(-18deg)" },
        },
        spinSlow: { "100%": { transform: "rotate(360deg)" } },
        wiggle: {
          "0%,100%": { transform: "rotate(-3deg)" },
          "50%": { transform: "rotate(3deg)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.8s infinite",
        float: "float 7s ease-in-out infinite",
        "pulse-ring": "pulseRing 2.8s ease-out infinite",
        marquee: "marquee 32s linear infinite",
        blob: "blob 14s ease-in-out infinite",
        shine: "shine 2.4s ease-in-out infinite",
        "spin-slow": "spinSlow 22s linear infinite",
        wiggle: "wiggle 3.5s ease-in-out infinite",
      },
    },
  },
  plugins: [],
} satisfies Config;
