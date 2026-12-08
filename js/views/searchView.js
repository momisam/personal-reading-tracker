// searchView.js: connects the search form to the API and shows the results.

import { searchBooks } from "../api/openLibrary.js";
import { createBookCard } from "../components/bookCard.js";
import { debounce } from "../utils/debounce.js";
import { $ } from "../utils/dom.js";

export function initSearchView() {
  const form = $("#search-form");
  const input = $("#search-input");
  const status = $("#search-status");
  const results = $("#search-results");
  const loadMoreBtn = $("#load-more");

  let currentQuery = "";   // the search currently shown
  let currentPage = 1;
  let requestId = 0;       // lets us ignore slow, outdated responses

  // Show a message under the search box. Options: loading spinner, error style.
  function setStatus(message, { loading = false, error = false } = {}) {
    status.className = error ? "status is-error" : "status";
    status.textContent = "";
    if (loading) {
      const spinner = document.createElement("span");
      spinner.className = "spinner";
      spinner.setAttribute("aria-hidden", "true");
      status.append(spinner);
    }
    status.append(message);
  }

  async function runSearch(query, page = 1) {
    const myRequest = ++requestId;      // number this request
    const isFirstPage = page === 1;

    currentQuery = query;
    currentPage = page;

    if (isFirstPage) {
      results.replaceChildren();        // clear old cards
      loadMoreBtn.hidden = true;
    }

    // Empty search: clear everything and stop.
    if (!query) {
      setStatus("");
      return;
    }

    setStatus(isFirstPage ? `Searching for “${query}”…` : "Loading more books…", {
      loading: true,
    });
    loadMoreBtn.disabled = true;

    try {
      const data = await searchBooks(query, page);

      // A newer search started while we waited, so throw this result away.
      if (myRequest !== requestId) return;

      if (isFirstPage && data.books.length === 0) {
        setStatus(`No books found for “${query}”. Try a different title, author, or keyword.`);
        return;
      }

      data.books.forEach((book, index) => {
        results.append(createBookCard(book, index));
      });

      setStatus(`Showing ${results.children.length} of ${data.total.toLocaleString()} results.`);
      loadMoreBtn.hidden = !data.hasMore;
    } catch (error) {
      if (myRequest !== requestId) return;
      console.error("Search failed:", error);
      setStatus("Sorry, we could not load books. Check your connection and try again.", {
        error: true,
      });
      // On a failed "Load more", keep the button visible so the user can retry.
      loadMoreBtn.hidden = isFirstPage;
    } finally {
      if (myRequest === requestId) loadMoreBtn.disabled = false;
    }
  }

  // Pressing Enter or clicking Search runs the search immediately.
  form.addEventListener("submit", (event) => {
    event.preventDefault();             // stop the browser from reloading the page
    runSearch(input.value.trim(), 1);
  });

  // Typing searches automatically after a short pause.
  const debouncedSearch = debounce(() => {
    const query = input.value.trim();
    if (query === currentQuery) return; // already showing this search
    runSearch(query, 1);
  }, 500);
  input.addEventListener("input", debouncedSearch);

  loadMoreBtn.addEventListener("click", () => {
    runSearch(currentQuery, currentPage + 1);
  });
}