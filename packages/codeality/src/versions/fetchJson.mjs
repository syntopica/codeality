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
    if (!response.ok)
      throw new Error(`${host} answered HTTP ${response.status}`)
    return await response.json()
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(`${host} did not answer within ${timeoutMs} ms`, {
        cause: error,
      })
    }
    throw error
  } finally {
    clearTimeout(timer)
  }
}
