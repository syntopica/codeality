import type { Page } from 'playwright'

import { checkAction } from '@/capture/checkAction.js'
import { checkPrematureEmptyState } from '@/capture/checkPrematureEmptyState.js'
import type { RouteConfig } from '@/config/RouteConfig.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * The checks that break the screen on purpose, so they run after every
 * recorder has stopped: writes made to fail, then data reads held back.
 */
export const disruptiveChecksOf = async (
  page: Page,
  route: RouteConfig,
  baseUrl: string,
): Promise<BehaviourFailure[]> => [
  ...(await checkAction(page, route.main).catch(() => [])),
  ...(await checkPrematureEmptyState(page, route, baseUrl).catch(() => [])),
]
