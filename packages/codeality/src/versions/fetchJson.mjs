/**
 * GET a JSON document with a hard timeout. Throws a message naming the host
 * on a non-2xx answer, a timeout or a network error, so the caller can report
 * why freshness is unknown.
 */
export async function fetchJson(url, { fetch, timeoutMs }) {
  const host = new URL(url).host
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { accept: 'application/json' },
    })
    if (!response.ok) {
      throw Object.assign(
        new Error(`${host} answered HTTP ${response.status}`),
        // A 5xx says the registry is down; a 404 is about one package.
        { transient: response.status >= 500 },
      )
    }
    return await response.json()
  } catch (error) {
    if (controller.signal.aborted) {
      throw Object.assign(
        new Error(`${host} did not answer within ${timeoutMs} ms`, {
          cause: error,
        }),
        { transient: true },
      )
    }
    // fetch rejects with a TypeError when the network itself fails.
    if (error instanceof TypeError) error.transient = true
    throw error
  } finally {
    clearTimeout(timer)
  }
}
