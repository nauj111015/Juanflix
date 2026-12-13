/** @type {import('tailwindcss').Config} */

// JuanFlix: the app's accent is spelled `purple-*` all over the screens; it is
// remapped here to a Netflix-style red so every one of them follows.
const juanflixRed = {
  50: "#FFF1F1",
  100: "#FFDFE0",
  200: "#FFC4C6",
  300: "#FF9BA0",
  400: "#FF6168",
  500: "#F0464E",
  600: "#E50914",
  700: "#B20710",
  800: "#8C0A11",
  900: "#730E14",
  950: "#3F0306",
};

module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        purple: juanflixRed,
      },
    },
  },
  plugins: [],
};
