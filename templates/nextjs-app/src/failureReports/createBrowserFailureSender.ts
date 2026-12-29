import { browserFailureLimits } from './browserFailureLimits'
import { browserFailureOf } from './browserFailureOf'

/** Reports a page's first few errors, and never causes another one. */
export function createBrowserFailureSender(): (
  error: unknown,
) => Promise<void> {
  let left: number = browserFailureLimits.perPage
  return async (error) => {
    try {
      if (left === 0) return
      const failure = browserFailureOf(error, globalThis.location.href)
      if (failure === null) return
      left -= 1
      await fetch(`${process.env.APP_BASE_PATH ?? ''}/api/browser-error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(failure),
        credentials: 'omit',
        keepalive: true,
      })
    } catch {
      // Reporting must not break the page.
    }
  }
}
