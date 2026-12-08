// debounce.js: delay a function until the user stops triggering it.

export function debounce(callback, delay = 500) {
  let timerId;                          // remembers the pending timer
  return function (...args) {
    clearTimeout(timerId);              // cancel the previous timer
    timerId = setTimeout(() => callback.apply(this, args), delay);
  };
}