// googleBooks.js: fetches extra book info (description, pages, rating, categories).
// Like openLibrary.js, it does NOT touch the page.

const VOLUMES_URL = "https://www.googleapis.com/books/v1/volumes";
const CACHE_PREFIX = "rt_gb_";   // sessionStorage keys start with this

// ---------- Cache helpers (sessionStorage, always wrapped in try/catch) ----------

// Returns { hit: true, data } if we have a saved answer, otherwise { hit: false }.
// "data" may be null, which means "we already looked and found nothing".
function readCache(key) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (raw === null) return { hit: false };
    return { hit: true, data: JSON.parse(raw) };
  } catch {
    return { hit: false };
  }
}

function writeCache(key, data) {
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data));
  } catch {
    // Storage full or blocked: not a problem, we just won't cache.
  }
}

// ---------- Cleaning helpers ----------

// Turn a description that may contain HTML into plain text.
function toPlainText(html) {
  if (!html) return "";
  const withBreaks = String(html)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n");
  // DOMParser reads the HTML WITHOUT running scripts; we keep only the text.
  const doc = new DOMParser().parseFromString(withBreaks, "text/html");
  return (doc.body.textContent || "").trim();
}

// Lowercase and remove punctuation so "Dune!" and "dune" compare equal.
function simplify(text) {
  return String(text || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
}

// For title searches: is this result plausibly the same book?
function titlesMatch(wanted, found) {
  const a = simplify(wanted);
  const b = simplify(found);
  return a !== "" && b !== "" && (a.includes(b) || b.includes(a));
}

// Convert one Google Books result into our own consistent object.
function normalizeVolume(item) {
  const info = item.volumeInfo || {};
  return {
    googleId: item.id || null,
    description: toPlainText(info.description),
    pageCount: Number(info.pageCount) > 0 ? Number(info.pageCount) : null,
    averageRating: typeof info.averageRating === "number" ? info.averageRating : null,
    ratingsCount: Number(info.ratingsCount) || 0,
    categories: Array.isArray(info.categories) ? info.categories : [],
  };
}

// ---------- Network ----------

// Run one search. Returns the list of items (possibly empty).
async function queryVolumes(q) {
  const params = new URLSearchParams({ q, maxResults: "5", printType: "books" });
  const response = await fetch(`${VOLUMES_URL}?${params}`);

  if (!response.ok) {
    throw new Error(`Google Books returned an error (status ${response.status}).`);
  }

  const data = await response.json();
  return Array.isArray(data.items) ? data.items : [];
}

// ---------- Public function ----------

// Look up extra info for one book (the object from openLibrary.js).
// Returns a normalized object, or null if Google has nothing for this book.
// Throws only for real network or server problems.
export async function fetchGoogleInfo(book) {
  const cacheKey = simplify(book.id || `${book.title} ${book.authors[0] || ""}`);
  const cached = readCache(cacheKey);
  if (cached.hit) return cached.data;

  let item = null;

  // 1) Try up to two ISBNs. An ISBN points to one exact edition.
  for (const isbn of (book.isbns || []).slice(0, 2)) {
    const items = await queryVolumes(`isbn:${isbn}`);
    if (items.length > 0) {
      item = items[0];
      break;
    }
  }

  // 2) Fallback: search by title and first author.
  if (!item) {
    let q = `intitle:${book.title}`;
    if (book.authors && book.authors[0]) q += ` inauthor:${book.authors[0]}`;
    const items = await queryVolumes(q);
    item = items.find((it) => titlesMatch(book.title, it.volumeInfo?.title)) || null;
  }

  const result = item ? normalizeVolume(item) : null;
  writeCache(cacheKey, result);   // cache "not found" too, so we don't ask again
  return result;
}