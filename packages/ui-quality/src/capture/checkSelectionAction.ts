import type { Page } from 'playwright'

import { blockSelectionWrites } from '@/capture/blockSelectionWrites.js'
import { DISMISS_NAME } from '@/capture/DISMISS_NAME.js'
import { MAX_SELECTION_ACTIONS } from '@/capture/MAX_SELECTION_ACTIONS.js'
import { openSelection } from '@/capture/openSelection.js'
import { parkPage } from '@/capture/parkPage.js'
import { pressSelectionAction } from '@/capture/pressSelectionAction.js'
import type { RouteConfig } from '@/config/RouteConfig.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/** Tries each action the selection of the main list brings up, one load each. */
export const checkSelectionAction = async (
  page: Page,
  route: RouteConfig,
  baseUrl: string,
): Promise<BehaviourFailure[]> => {
  const failures: BehaviourFailure[] = []
  const hold = await blockSelectionWrites(page)
  try {
    let selection = await openSelection(page, route, baseUrl, hold)
    const actions = selection.actions
      .filter((name) => !DISMISS_NAME.test(name))
      .slice(0, MAX_SELECTION_ACTIONS)
    for (const [position, action] of actions.entries()) {
      if (position) {
        await hold.release()
        selection = await openSelection(page, route, baseUrl, hold)
      }
      const index = selection.all.indexOf(action)
      if (index < 0) continue
      const failure = await pressSelectionAction(
        page,
        action,
        index,
        selection.ticked,
      ).catch(() => null)
      if (failure) failures.push(failure)
    }
  } finally {
    await hold.release()
    await parkPage(page)
  }
  return failures
}
