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
        brand: {
          primary: "#00B67A",
          secondary: "#005128",
          dark: "#0A0A0A",
          card: "#141414",
          border: "#2A2A2A",
          muted: "#6B7280",
          text: "#E5E7EB",
        },
      },
    },
  },
  plugins: [],
};
export default config;
