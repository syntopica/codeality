import type { BrowserContext, Route } from 'playwright'

import type { InjectedFailure } from '@/capture/InjectedFailure.js'
import { SAFE_METHODS } from '@/capture/SAFE_METHODS.js'

/**
 * Answers every write with HTTP 500 and never lets it reach the server, so an
 * action can be made to fail on a real, even production, site without changing
 * anything there. The whole context is covered, not the page alone: a form can
 * submit to a new window, and a service worker sends the page's writes itself.
 */
export const failWrites = async (
  context: BrowserContext,
): Promise<InjectedFailure> => {
  let attempted = false
  const handler = async (route: Route): Promise<void> => {
    if (SAFE_METHODS.has(route.request().method())) {
      await route.fallback()
      return
    }
    attempted = true
    await route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({
        error: { code: 'INJECTED', message: 'Injected failure' },
      }),
    })
  }
  await context.route('**/*', handler)
  return {
    attempted: () => attempted,
    stop: async () => {
      await context.unroute('**/*', handler)
    },
  }
}
