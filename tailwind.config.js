/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: { colors: { ink: "#10101a", panel: "#191927", violet: "#8b5cf6", accent: "#a78bfa" }, boxShadow: { glow: "0 0 35px rgba(139,92,246,.22)" } } },
  plugins: []
};
