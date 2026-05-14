/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: [
          "IBM Plex Mono",
          " ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        glow: "0 0 24px rgba(80, 230, 255, 0.28)",
        amber: "0 0 22px rgba(244, 177, 72, 0.22)",
        danger: "0 0 28px rgba(255, 64, 64, 0.26)",
      },
      keyframes: {
        flicker: {
          "0%, 100%": { opacity: "0.92" },
          "13%": { opacity: "0.72" },
          "18%": { opacity: "1" },
          "55%": { opacity: "0.84" },
          "63%": { opacity: "0.96" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100%)" },
        },
        hum: {
          "0%, 100%": { transform: "scale(1)", filter: "brightness(0.96)" },
          "50%": { transform: "scale(1.006)", filter: "brightness(1.16)" },
        },
      },
      animation: {
        flicker: "flicker 3.8s infinite",
        scan: "scan 5.5s linear infinite",
        hum: "hum 4.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
