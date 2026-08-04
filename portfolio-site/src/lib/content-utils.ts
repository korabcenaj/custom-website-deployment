/**
 * Shared content helpers for the engineering knowledge base.
 * Centralises taxonomy slugification and reading-time formatting so every
 * collection page uses identical URL conventions.
 */

/**
 * Slugify a taxonomy label (category or tag) into the URL segment format used
 * across the engineering section: lowercase, whitespace collapsed to dashes.
 *
 * Example: "Platform Engineering" -> "platform-engineering"
 */
export function slugifyTaxonomy(label: string): string {
  return label.toLowerCase().replace(/\s+/g, '-');
}

/**
 * Format a date as a short, readable string (e.g. "15 Jan 2026").
 */
export function formatDate(date: Date, opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' }): string {
  return new Date(date).toLocaleDateString('en-GB', opts);
}
