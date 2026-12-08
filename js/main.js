// main.js: entry point of the app.
import { getSettings, saveSettings } from "./storage.js";
import { initSearchView } from "./views/searchView.js";   // NEW

const root = document.documentElement;       // the <html> element
const themeToggle = document.querySelector("#theme-toggle");

// Decide which theme to start with:
// 1) the saved choice, 2) otherwise the device's dark-mode setting, 3) otherwise light.
function getInitialTheme() {
  const saved = getSettings().theme;
  if (saved === "light" || saved === "dark") return saved;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
}

// Apply a theme to the page and update the button to match.
function applyTheme(theme) {
  const isDark = theme === "dark";
  root.dataset.theme = theme;                // triggers the [data-theme="dark"] CSS
  themeToggle.innerHTML = `<span aria-hidden="true">${isDark ? "☀️" : "🌙"}</span>`;
  themeToggle.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );
}

// Runs when the button is clicked: flip the theme and remember it.
themeToggle.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  saveSettings({ theme: next });
});

applyTheme(getInitialTheme());
initSearchView();                            // NEW
console.log("Personal Reading Tracker: main.js loaded");