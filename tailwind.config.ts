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
        mint: "#E1EFEB",
        canvas: "#F5F8F6",
        ink: "#14231C",
        "ink-soft": "#2B3B33",
        green: {
          DEFAULT: "#0B5D3B",
          hover: "#08492E",
        },
        deep: {
          DEFAULT: "#06422A",
          card: "#0D5538",
          hover: "#126342",
        },
        butter: "#FFD76A",
        leaf: "#BFE5C4",
        coral: "#FFB4A0",
        line: "#D5E0DA",
      },
      borderRadius: {
        slip: "6px",
        control: "12px",
        card: "16px",
        tray: "28px",
        panel: "32px",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        quote: ["var(--font-quote)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(20, 35, 28, 0.05), 0 10px 28px -12px rgba(6, 66, 42, 0.14)",
        slip: "0 2px 4px rgba(20, 35, 28, 0.06), 0 14px 32px -12px rgba(6, 66, 42, 0.22)",
        composer: "0 2px 6px rgba(20, 35, 28, 0.05), 0 24px 56px -20px rgba(6, 66, 42, 0.20)",
        tray: "inset 0 2px 6px rgba(20, 35, 28, 0.08), inset 0 -1px 0 rgba(255, 255, 255, 0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
