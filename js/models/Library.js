// Library.js: the user's saved books. Every change is saved immediately.

import { getLibrary, saveLibrary } from "../storage.js";

export const SHELVES = ["want", "reading", "finished"];

export class Library {
  constructor() {
    this.books = getLibrary();        // array, newest first
    this.listeners = [];              // functions to call when something changes
  }

  // ---------- Reading ----------

  getAll() {
    return [...this.books];
  }

  get(id) {
    return this.books.find((book) => book.id === id) || null;
  }

  has(id) {
    return this.get(id) !== null;
  }

  // Number of books per shelf, plus the total.
  counts() {
    const counts = { all: this.books.length, want: 0, reading: 0, finished: 0 };
    this.books.forEach((book) => { counts[book.shelf] += 1; });
    return counts;
  }

  // Progress as a whole-number percentage (0 to 100).
  getProgress(book) {
    if (book.shelf === "finished") return 100;
    if (!book.pages) return 0;
    return Math.min(100, Math.round((book.currentPage / book.pages) * 100));
  }

  // ---------- Changing ----------

  // Add a book (the merged object from bookService). Returns { ok, reason }.
  add(book, shelf = "want") {
    if (!SHELVES.includes(shelf)) return { ok: false, reason: "invalid-shelf" };
    if (this.has(book.id)) return { ok: false, reason: "duplicate" };

    const entry = {
      id: book.id,
      title: book.title,
      authors: book.authors || [],
      year: book.year || null,
      coverUrl: book.coverUrl || null,
      pages: book.pages || null,
      shelf,
      addedAt: new Date().toISOString(),
      rating: 0,                       // 0 = not rated yet
      notes: "",
      currentPage: 0,
      finishedAt: null,
    };

    this.books.unshift(entry);         // newest first
    this.#commit();
    return { ok: true };
  }

  // Move a book to another shelf. Returns the updated book or null.
  move(id, shelf) {
    const book = this.get(id);
    if (!book || !SHELVES.includes(shelf)) return null;

    book.shelf = shelf;
    if (shelf === "finished") {
      book.finishedAt = new Date().toISOString();
      if (book.pages) book.currentPage = book.pages;   // 100% progress
    } else {
      book.finishedAt = null;
    }
    this.#commit();
    return book;
  }

  // Remove a book. Returns { book, index } so the removal can be undone.
  remove(id) {
    const index = this.books.findIndex((book) => book.id === id);
    if (index === -1) return null;
    const [book] = this.books.splice(index, 1);
    this.#commit();
    return { book, index };
  }

  // Undo a removal: put the book back where it was.
  restore(book, index) {
    if (this.has(book.id)) return;
    this.books.splice(Math.min(index, this.books.length), 0, book);
    this.#commit();
  }

  // Change simple fields such as rating, notes, currentPage.
  update(id, changes) {
    const book = this.get(id);
    if (!book) return null;
    Object.assign(book, changes);
    this.#commit();
    return book;
  }

  // ---------- Listening ----------

  // Screens call subscribe(fn) so they can redraw when the library changes.
  subscribe(listener) {
    this.listeners.push(listener);
  }

  // Private method: save, then tell the listeners.
  #commit() {
    saveLibrary(this.books);
    this.listeners.forEach((listener) => listener());
  }
}

// One shared library for the whole app.
export const library = new Library();