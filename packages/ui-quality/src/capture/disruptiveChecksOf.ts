import type { Page } from 'playwright'

import { checkAction } from '@/capture/checkAction.js'
import { checkPrematureEmptyState } from '@/capture/checkPrematureEmptyState.js'
import { checkSelectionAction } from '@/capture/checkSelectionAction.js'
import type { DisruptedReading } from '@/capture/DisruptedReading.js'
import type { RouteConfig } from '@/config/RouteConfig.js'

/**
 * The checks that break the screen on purpose, so they run after every
 * recorder has stopped: writes made to fail, the writes of a selection answered in
 * the browser, then data reads held back.
 */
export const disruptiveChecksOf = async (
  page: Page,
  route: RouteConfig,
  baseUrl: string,
  enabled: string[] = [],
): Promise<DisruptedReading> => {
  const action: DisruptedReading = await checkAction(
    page,
    route.main,
    enabled,
  ).catch(() => ({ behaviour: [] }))
  return {
    ...action,
    behaviour: [
      ...action.behaviour,
      ...(await checkSelectionAction(page, route, baseUrl).catch(() => [])),
      ...(await checkPrematureEmptyState(page, route, baseUrl).catch(() => [])),
    ],
  }
}
