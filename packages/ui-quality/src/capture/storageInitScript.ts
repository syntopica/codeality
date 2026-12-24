/**
 * A script that writes a route's `localStorage` entries before the page's own
 * scripts run. It checks the URL because an init script stays on the page for
 * every later navigation, and each route must see only its own entries. The
 * browser reports the address encoded, accents and spaces included, so the
 * browser itself encodes the one it is compared with.
 */
export const storageInitScript = (
  url: string,
  entries: Record<string, string>,
): string =>
  `if (location.href === new URL(${JSON.stringify(url)}).href) {` +
  `for (const [key, value] of Object.entries(${JSON.stringify(entries)})) localStorage.setItem(key, value)` +
  `}`
