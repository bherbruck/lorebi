/**
 * This file is the entry point for the React app, it sets up the root
 * element and renders the App component to the DOM.
 *
 * It is included in `src/index.html`.
 */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app";

// Suppress Monaco editor cancellation errors during HMR
// These are internal Monaco errors that don't affect functionality
window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  if (reason?.type === "cancelation" ||
      String(reason).includes("cancel")) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return false;
  }
}, true);

// Also catch error events (including "n?.cancel is not a function")
window.addEventListener("error", (event) => {
  const msg = event.message || "";
  const errStr = event.error ? String(event.error) : "";
  if (msg.includes("cancel") ||
      msg.includes("cancelation") ||
      errStr.includes("cancel") ||
      event.error?.type === "cancelation") {
    event.preventDefault();
    event.stopImmediatePropagation();
    return false;
  }
}, true);

const elem = document.getElementById("root")!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

if (import.meta.hot) {
  // With hot module reloading, `import.meta.hot.data` is persisted.
  const root = (import.meta.hot.data.root ??= createRoot(elem));
  root.render(app);
} else {
  // The hot module reloading API is not available in production.
  createRoot(elem).render(app);
}
