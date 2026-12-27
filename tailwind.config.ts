import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg:      { DEFAULT: "#090e14", surface: "#0f1923", elevated: "#162030", border: "#1e2d3d" },
        accent:  { DEFAULT: "#06b6d4", dim: "#0891b2" },
        grade:   { a: "#10b981", b: "#06b6d4", c: "#f59e0b", d: "#f97316", f: "#ef4444" },
        issue:   { critical: "#ef4444", high: "#f97316", medium: "#f59e0b", low: "#3b82f6", info: "#6b7280" },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      animation: {
        "spin-slow": "spin 3s linear infinite",
        "pulse-cyan": "pulse-cyan 2s ease-in-out infinite",
      },
      keyframes: {
        "pulse-cyan": {
          "0%,100%": { boxShadow: "0 0 0 0 rgba(6,182,212,0.4)" },
          "50%":      { boxShadow: "0 0 0 8px rgba(6,182,212,0)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
