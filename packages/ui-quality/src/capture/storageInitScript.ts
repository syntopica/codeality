import { REPLACED_STORAGE_KEY } from '@/capture/REPLACED_STORAGE_KEY.js'

/**
 * A script that writes a route's `localStorage` entries before the page's own
 * scripts run. It checks the URL because an init script stays on the page for
 * every later navigation, and each route must see only its own entries. The
 * browser reports the address encoded, accents and spaces included, so the
 * browser itself encodes the one it is compared with. What each key held before
 * the first write is noted for `RESTORE_STORAGE_SCRIPT`.
 */
export const storageInitScript = (
  url: string,
  entries: Record<string, string>,
): string =>
  `if (location.href === new URL(${JSON.stringify(url)}).href) {` +
  `const kept = JSON.parse(sessionStorage.getItem('${REPLACED_STORAGE_KEY}') ?? '{}');` +
  `for (const [key, value] of Object.entries(${JSON.stringify(entries)})) {` +
  `if (!Object.hasOwn(kept, key)) kept[key] = localStorage.getItem(key);` +
  `localStorage.setItem(key, value) }` +
  `sessionStorage.setItem('${REPLACED_STORAGE_KEY}', JSON.stringify(kept))` +
  `}`
