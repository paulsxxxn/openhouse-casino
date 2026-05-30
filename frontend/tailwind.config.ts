import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        casino: {
          bg:       "#0a0f1e",   // deep navy
          surface:  "#0e1628",   // dark navy surface
          elevated: "#162040",   // card elevated surface
          border:   "#1e3060",   // blue-tinted border
          gold:     "#c9a84c",   // warm gold — primary accent
          goldDim:  "#8a6f2e",   // muted gold
          goldLight:"#e8c97a",   // light gold for gradients
          purple:   "#2a4080",   // deep blue (replaces purple role)
          purpleDim:"#1a2850",   // dim blue
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "Times New Roman", "serif"],
        sans:    ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      animation: {
        "pulse-gold": "pulseGold 3s ease-in-out infinite",
        "shimmer":    "shimmer 2s linear infinite",
        "float":      "float 3s ease-in-out infinite",
        "glow":       "glow 2.5s ease-in-out infinite",
      },
      keyframes: {
        pulseGold: {
          "0%, 100%": { boxShadow: "0 0 16px rgba(201,168,76,0.25)" },
          "50%":       { boxShadow: "0 0 32px rgba(201,168,76,0.55)" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-200% center" },
          "100%": { backgroundPosition:  "200% center" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":       { transform: "translateY(-8px)" },
        },
        glow: {
          "0%, 100%": { opacity: "0.5" },
          "50%":       { opacity: "1" },
        },
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gold-shimmer":
          "linear-gradient(90deg,transparent 0%,rgba(201,168,76,0.35) 50%,transparent 100%)",
      },
      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};

export default config;
