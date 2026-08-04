"use strict";
/**
 * theme.js — resolve and persist the color theme.
 *
 * Runs synchronously in <head> (before the stylesheet) so there is no
 * flash of the wrong theme. The active theme is stored on <html data-theme>
 * and read by the CSS attribute selectors ([data-theme="light"]). It is an
 * external file (script-src 'self' CSP-compliant; no inline script).
 *
 * Priority: explicit localStorage choice → system preference → dark (default).
 */
(function () {
  var stored = null;
  try {
    stored = localStorage.getItem("theme");
  } catch (e) {
    /* storage unavailable (private mode) — fall back to system preference */
  }
  var prefersLight =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  var theme =
    stored === "light" || stored === "dark"
      ? stored
      : prefersLight
        ? "light"
        : "dark";

  document.documentElement.dataset.theme = theme;

  function setTheme(next) {
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch (e) {
      /* ignore write failures */
    }
  }

  function toggleTheme() {
    setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  }

  window.__setTheme = setTheme;
  window.__toggleTheme = toggleTheme;

  // Follow system changes until the user makes an explicit choice.
  if (window.matchMedia) {
    window
      .matchMedia("(prefers-color-scheme: light)")
      .addEventListener("change", function (event) {
        var explicit = null;
        try {
          explicit = localStorage.getItem("theme");
        } catch (e) {
          /* ignore */
        }
        if (explicit !== "light" && explicit !== "dark") {
          document.documentElement.dataset.theme = event.matches ? "light" : "dark";
        }
      });
  }
})();
