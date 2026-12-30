import { REPLACED_STORAGE_KEY } from '@/capture/REPLACED_STORAGE_KEY.js'

/**
 * A script that writes a route's `localStorage` entries before the page's own
 * scripts run. It checks the URL because an init script stays on the page for
 * every later navigation, and each route must see only its own entries. The
 * browser reports the address encoded, accents and spaces included, so the
 * browser itself encodes the one it is compared with. What each key held before
 * the first write is noted for `RESTORE_STORAGE_SCRIPT`, in `localStorage` too
 * and before the entries: a page that redirects at once loses what it wrote to
 * `sessionStorage`, and the entries then stayed for every later route.
 */
export const storageInitScript = (
  url: string,
  entries: Record<string, string>,
): string =>
  `if (location.href === new URL(${JSON.stringify(url)}).href) {` +
  `const entries = Object.entries(${JSON.stringify(entries)});` +
  `const kept = JSON.parse(localStorage.getItem('${REPLACED_STORAGE_KEY}') ?? '{}');` +
  `for (const [key] of entries) if (!Object.hasOwn(kept, key)) kept[key] = localStorage.getItem(key);` +
  `localStorage.setItem('${REPLACED_STORAGE_KEY}', JSON.stringify(kept));` +
  `for (const [key, value] of entries) localStorage.setItem(key, value)` +
  `}`
