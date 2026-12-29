import type { Page, Route } from 'playwright'

import { prematureEmptyStateFailureOf } from '@/behaviour/prematureEmptyStateFailureOf.js'
import { askedBeforeIdle } from '@/capture/askedBeforeIdle.js'
import { clickThrough } from '@/capture/clickThrough.js'
import { EARLY_PAINT_WAIT_MS } from '@/capture/EARLY_PAINT_WAIT_MS.js'
import { paintedStateOf } from '@/capture/paintedStateOf.js'
import { parkPage } from '@/capture/parkPage.js'
import { settlePage } from '@/capture/settlePage.js'
import type { RouteConfig } from '@/config/RouteConfig.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Loads the route again with its data reads held back, reads what is painted
 * meanwhile, then lets them through and compares. A route whose data arrives
 * with the document asks for nothing and is not judged.
 */
export const checkPrematureEmptyState = async (
  page: Page,
  { path, main, click }: RouteConfig,
  baseUrl: string,
): Promise<BehaviourFailure[]> => {
  let release = (): void => undefined
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let asked = (): void => undefined
  const firstAsk = new Promise<boolean>((resolve) => {
    asked = () => {
      resolve(true)
    }
  })
  const hold = async (route: Route): Promise<void> => {
    const request = route.request()
    if (
      request.method() === 'GET' &&
      ['fetch', 'xhr'].includes(request.resourceType())
    ) {
      asked()
      await gate
    }
    await route.fallback()
  }
  // Going to the hash address the page is already on loads nothing again.
  await parkPage(page)
  await page.route('**/*', hold)
  try {
    await page.goto(baseUrl + path, { waitUntil: 'domcontentloaded' })
    await clickThrough(page, click)
    const held = await askedBeforeIdle(page, firstAsk)
    if (!held) return []
    await page.waitForTimeout(EARLY_PAINT_WAIT_MS)
    const early = await paintedStateOf(page, main)
    release()
    await settlePage(page)
    const failure = prematureEmptyStateFailureOf(
      early,
      await paintedStateOf(page, main),
    )
    return failure ? [failure] : []
  } finally {
    release()
    await page.unroute('**/*', hold)
  }
}
