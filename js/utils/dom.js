// dom.js: small helpers for working with the page.

// Shortcut for document.querySelector. Throws a clear error if the element is
// missing, which usually means a typo in an id.
export function $(selector, parent = document) {
  const element = parent.querySelector(selector);
  if (!element) {
    throw new Error(`Element not found: ${selector}`);
  }
  return element;
}