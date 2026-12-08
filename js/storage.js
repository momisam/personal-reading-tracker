// storage.js: safe helpers for localStorage.
// Every key used by the app is listed here so names stay consistent.

const KEYS = {
  library: "rt_library",
  settings: "rt_settings",
};

// Used when nothing is saved yet. theme: null means "follow the device setting".
const DEFAULT_SETTINGS = {
  theme: null,
  sort: "recent",
};

// Read a value and convert it from text back into a JavaScript value.
// If anything goes wrong, return the fallback instead of crashing.
function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`Could not read "${key}" from localStorage:`, error);
    return fallback;
  }
}

// Convert a value to text and save it. Returns true if it worked.
function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Could not save "${key}" to localStorage:`, error);
    return false;
  }
}

// ---------- Settings ----------

export function getSettings() {
  const saved = readJSON(KEYS.settings, {});
  // Ignore saved data that is not a plain object (corrupted or edited by hand)
  const isValid = saved && typeof saved === "object" && !Array.isArray(saved);
  return { ...DEFAULT_SETTINGS, ...(isValid ? saved : {}) };
}

// Merge new values into the saved settings, e.g. saveSettings({ theme: "dark" })
export function saveSettings(changes) {
  const updated = { ...getSettings(), ...changes };
  writeJSON(KEYS.settings, updated);
  return updated;
}


// ---------- Library ----------

const VALID_SHELVES = ["want", "reading", "finished"];

// A saved book must have an id, a title, and a valid shelf.
function isValidBook(book) {
  return (
    book &&
    typeof book === "object" &&
    typeof book.id === "string" && book.id !== "" &&
    typeof book.title === "string" &&
    VALID_SHELVES.includes(book.shelf)
  );
}

// Returns an array of saved books. Corrupted entries are dropped, not fatal.
export function getLibrary() {
  const saved = readJSON(KEYS.library, []);
  return Array.isArray(saved) ? saved.filter(isValidBook) : [];
}

// Returns true if saving worked, false if the browser refused (e.g. storage full).
export function saveLibrary(books) {
  return writeJSON(KEYS.library, books);
}