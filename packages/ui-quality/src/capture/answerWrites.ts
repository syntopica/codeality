import type { BrowserContext, Route } from 'playwright'

import { SAFE_METHODS } from '@/capture/SAFE_METHODS.js'
import type { StubbedWrites } from '@/capture/StubbedWrites.js'

/**
 * Answers every HTTP write in the browser, so it never reaches the server. A
 * GET with side effects and a WebSocket message still do: see
 * `holdSocketFrames` for the second. The whole context is covered, not the page alone: a form can
 * submit to a new window, and a service worker sends the page's writes itself.
 */
export const answerWrites = async (
  context: BrowserContext,
  status: number,
  body: string,
): Promise<StubbedWrites> => {
  const sent: string[] = []
  const handler = async (route: Route): Promise<void> => {
    const request = route.request()
    if (SAFE_METHODS.has(request.method())) {
      await route.fallback()
      return
    }
    sent.push(`${request.url()}\n${request.postData() ?? ''}`)
    await route.fulfill({ status, contentType: 'application/json', body })
  }
  await context.route('**/*', handler)
  return {
    attempted: () => sent.length > 0,
    sent: () => sent,
    stop: async () => {
      await context.unroute('**/*', handler)
    },
  }
}
