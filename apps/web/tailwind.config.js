/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        noirBg: "#0a0c11",
        noirPanel: "#121722",
        noirRoad: "#1c2433",
        noirAccent: "#f0b34d",
        noirDanger: "#d64747"
      }
    }
  },
  plugins: []
};
