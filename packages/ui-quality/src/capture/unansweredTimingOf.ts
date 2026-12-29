import type { Request } from 'playwright'

import type { RequestTiming } from '@/model/RequestTiming.js'

/** A request that has waited `durationMs` without a response. */
export const unansweredTimingOf = (
  request: Request,
  durationMs: number,
): RequestTiming => {
  const url = new URL(request.url())
  return {
    method: request.method(),
    url: url.href,
    path: url.pathname + url.search,
    action: request.headers()['next-action'] ?? null,
    durationMs,
    unanswered: true,
  }
}
