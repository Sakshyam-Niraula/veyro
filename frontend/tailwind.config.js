/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        veyro: {
          navy: "#101426",
          indigo: "#171B36",
          violet: "#8B5CF6",
          cyan: "#22D3EE",
          pink: "#EC4899",
          cloud: "#F8FAFC",
        },
      },
      fontFamily: {
        sans: [
          "Plus Jakarta Sans",
          "Inter",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "Space Grotesk",
          "Plus Jakarta Sans",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
      },
      boxShadow: {
        glass: "0 20px 50px rgba(4, 7, 20, 0.55), inset 0 1px 0 rgba(248, 250, 252, 0.14)",
        glowViolet: "0 0 28px rgba(139, 92, 246, 0.35)",
        glowCyan: "0 0 28px rgba(34, 211, 238, 0.3)",
        glowPink: "0 0 28px rgba(236, 72, 153, 0.3)",
      },
    },
  },
  plugins: [],
};
