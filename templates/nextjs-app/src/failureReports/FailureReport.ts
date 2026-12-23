/** What a caller may say about a failure. No request, user or job data. */
export type FailureReport = {
  surface: 'web' | 'worker' | 'browser'
  /** A fixed name chosen in code, such as `uncaught-route` or a queue name. */
  operation: string
  error: unknown
  /** A route template (`/orders/[id]`), never a requested path. */
  route?: string | undefined
}
