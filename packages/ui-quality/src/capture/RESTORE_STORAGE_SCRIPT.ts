import { REPLACED_STORAGE_KEY } from '@/capture/REPLACED_STORAGE_KEY.js'

/**
 * Puts back the `localStorage` keys a route was seeded with: its own value for a
 * key that had one, such as one of the login state, and nothing otherwise. A
 * blank or error page has no storage to reach, and wrote none.
 */
export const RESTORE_STORAGE_SCRIPT = `(() => {
  try {
    const kept = JSON.parse(sessionStorage.getItem('${REPLACED_STORAGE_KEY}') ?? '{}')
    for (const [key, value] of Object.entries(kept))
      if (value === null) localStorage.removeItem(key)
      else localStorage.setItem(key, value)
    sessionStorage.removeItem('${REPLACED_STORAGE_KEY}')
  } catch {}
})()`
