import type { Page, Request, Response } from 'playwright'

import { DATA_RESOURCE_TYPES } from '@/capture/DATA_RESOURCE_TYPES.js'
import { isSameSite } from '@/capture/isSameSite.js'
import type { UnansweredRequests } from '@/capture/UnansweredRequests.js'
import { unansweredTimingOf } from '@/capture/unansweredTimingOf.js'

/**
 * Follows the data requests of a page's own site that have no response yet. A
 * response that has started (an event stream) takes its request out, and so
 * does a failure before the screen was measured. A path that already answered
 * once is left out, as the next request of a long poll. The first request of a
 * long poll looks like any hung request and is reported.
 */
export const trackUnansweredRequests = (page: Page): UnansweredRequests => {
  const open = new Map<Request, number>()
  const answered = new Set<string>()
  let measuredAt: number | null = null
  const keyOf = (request: Request): string =>
    `${request.method()} ${new URL(request.url()).pathname}`
  const onRequest = (request: Request): void => {
    if (measuredAt !== null) return
    if (!DATA_RESOURCE_TYPES.has(request.resourceType())) return
    const url = new URL(request.url())
    if (!url.protocol.startsWith('http')) return
    if (request.frame() !== page.mainFrame()) return
    if (!isSameSite(url, new URL(page.url() || url.href))) return
    open.set(request, Date.now())
  }
  const onResponse = (response: Response): void => {
    const request = response.request()
    answered.add(keyOf(request))
    open.delete(request)
  }
  const onFailed = (request: Request): void => {
    if (measuredAt === null) open.delete(request)
  }
  page.on('request', onRequest)
  page.on('response', onResponse)
  page.on('requestfailed', onFailed)
  return {
    measured: () => {
      measuredAt ??= Date.now()
    },
    stop: () => {
      page.off('request', onRequest)
      page.off('response', onResponse)
      page.off('requestfailed', onFailed)
      const end = measuredAt ?? Date.now()
      return [...open]
        .filter(([request]) => !answered.has(keyOf(request)))
        .map(([request, started]) => unansweredTimingOf(request, end - started))
    },
  }
}
