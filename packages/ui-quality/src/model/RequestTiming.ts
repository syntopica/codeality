/** One data request a page made while it loaded, and how long it took. */
export type RequestTiming = {
  method: string
  /** The whole address, to send the request again. */
  url: string
  /** Path and query, without the origin, as reports name it. */
  path: string
  /** The Next.js server action id the request invoked, when it was one. */
  action: string | null
  durationMs: number
  /** No response had started when the screen was measured; `durationMs` is the wait so far. */
  unanswered?: boolean
  /**
   * A second timing of a slow GET, taken once the page had settled; absent
   * when the request was fast or could not be repeated safely.
   */
  retimedMs?: number
}
