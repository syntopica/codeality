import { checkAction } from '@/capture/checkAction.js'
import { checkPrematureEmptyState } from '@/capture/checkPrematureEmptyState.js'
import { checkSelectionAction } from '@/capture/checkSelectionAction.js'
import type { DisruptedReading } from '@/capture/DisruptedReading.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'

/**
 * The checks that break the screen on purpose, so they run after every
 * recorder has stopped: writes made to fail, the writes of a selection answered in
 * the browser when the project asks for it, then data reads held back.
 */
export const disruptiveChecksOf = async ({
  page,
  route,
  baseUrl,
  exercise,
  disruptiveRules: enabled = [],
}: ScreenRequest): Promise<DisruptedReading> => {
  if (!exercise) return { behaviour: [] }
  const action: DisruptedReading = await checkAction(
    page,
    route.main,
    enabled,
  ).catch(() => ({ behaviour: [] }))
  return {
    ...action,
    behaviour: [
      ...action.behaviour,
      ...(enabled.includes('selection-partial')
        ? await checkSelectionAction(page, route, baseUrl).catch(() => [])
        : []),
      ...(await checkPrematureEmptyState(page, route, baseUrl).catch(() => [])),
    ],
  }
}
