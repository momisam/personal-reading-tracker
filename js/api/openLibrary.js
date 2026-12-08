// openLibrary.js: talks to the Open Library API.
// It does NOT touch the page. It only fetches data and returns clean objects.

const SEARCH_URL = "https://openlibrary.org/search.json";
const COVER_URL = "https://covers.openlibrary.org/b/id";
const PAGE_SIZE = 12;   // how many books we ask for per request

// Only ask for the fields we need. This makes responses smaller and faster.
const FIELDS = "key,title,author_name,first_publish_year,cover_i,isbn,subject,number_of_pages_median";

// Build a cover image address. size can be "S", "M" or "L".
// Returns null when the book has no cover, so the page can show a fallback.
export function getCoverUrl(coverId, size = "M") {
  return coverId ? `${COVER_URL}/${coverId}-${size}.jpg` : null;
}

// Convert one raw Open Library result into our own consistent book object.
function normalizeBook(doc) {
  return {
    id: doc.key,                                   // e.g. "/works/OL66554W"
    title: doc.title || "Untitled",
    authors: Array.isArray(doc.author_name) ? doc.author_name : [],
    year: doc.first_publish_year || null,
    coverId: doc.cover_i || null,
    coverUrl: getCoverUrl(doc.cover_i, "M"),
    isbns: Array.isArray(doc.isbn) ? doc.isbn.slice(0, 5) : [],
    subjects: Array.isArray(doc.subject) ? doc.subject.slice(0, 8) : [],
    pages: Number(doc.number_of_pages_median) > 0 ? Number(doc.number_of_pages_median) : null,  // keep a few for Phase 5
  };
}

// Search for books. page starts at 1.
// Returns { books: [...], total: number, page: number, hasMore: boolean }
export async function searchBooks(query, page = 1) {
  const cleaned = query.trim();

  // Empty search: skip the network request completely
  if (!cleaned) {
    return { books: [], total: 0, page: 1, hasMore: false };
  }

  // URLSearchParams safely encodes spaces and special characters
  const params = new URLSearchParams({
    q: cleaned,
    page: String(page),
    limit: String(PAGE_SIZE),
    fields: FIELDS,
  });

  const response = await fetch(`${SEARCH_URL}?${params}`);

  // fetch() only fails on network problems. A server error (404, 500...)
  // still "succeeds", so we check response.ok ourselves.
  if (!response.ok) {
    throw new Error(`Open Library returned an error (status ${response.status}).`);
  }

  const data = await response.json();    // convert the JSON text into a JavaScript object
  const docs = Array.isArray(data.docs) ? data.docs : [];
  const total = Number(data.numFound) || 0;

  return {
    books: docs.map(normalizeBook),
    total,
    page,
    hasMore: page * PAGE_SIZE < total,   // are there more pages after this one?
  };
}

// Load ONE book by its work id (e.g. "OL66554W"). Returns a book object or null.
export async function getBookByWorkId(workId) {
  const params = new URLSearchParams({
    q: `key:/works/${workId}`,
    limit: "1",
    fields: FIELDS,
  });

  const response = await fetch(`${SEARCH_URL}?${params}`);
  if (!response.ok) {
    throw new Error(`Open Library returned an error (status ${response.status}).`);
  }

  const data = await response.json();
  const doc = Array.isArray(data.docs) ? data.docs[0] : null;
  return doc ? normalizeBook(doc) : null;
}