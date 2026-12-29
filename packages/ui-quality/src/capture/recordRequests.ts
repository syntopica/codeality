import type { Page, Request } from 'playwright'

import { DATA_RESOURCE_TYPES } from '@/capture/DATA_RESOURCE_TYPES.js'
import type { RequestRecorder } from '@/capture/RequestRecorder.js'
import { requestTimingOf } from '@/capture/requestTimingOf.js'
import { trackUnansweredRequests } from '@/capture/trackUnansweredRequests.js'

/** Starts timing the data requests a page makes. */
export const recordRequests = (page: Page): RequestRecorder => {
  const requests: RequestRecorder['requests'] = []
  const ignored = new WeakSet<Request>()
  const unanswered = trackUnansweredRequests(page)
  const onIgnored = (request: Request): void => {
    ignored.add(request)
  }
  const onFinished = (request: Request): void => {
    if (ignored.has(request)) return
    if (!DATA_RESOURCE_TYPES.has(request.resourceType())) return
    const timing = requestTimingOf(request)
    if (timing) requests.push(timing)
  }
  page.on('requestfinished', onFinished)
  return {
    requests,
    ignoreNew: () => {
      unanswered.measured()
      page.on('request', onIgnored)
    },
    stop: () => {
      page.off('request', onIgnored)
      page.off('requestfinished', onFinished)
      requests.push(...unanswered.stop())
    },
  }
}
