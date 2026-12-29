import type { Page } from 'playwright'

import { listActions } from '@/capture/listActions.js'
import type { ListedAction } from '@/capture/ListedAction.js'
import { MENU_WAIT_MS } from '@/capture/MENU_WAIT_MS.js'
import { STABLE_INTERVAL_MS } from '@/capture/STABLE_INTERVAL_MS.js'

/**
 * The actions once the menu just opened has filled: something new that then
 * stayed for two reads, or whatever there is when the wait runs out.
 */
export const menuActionsOf = async (
  page: Page,
  before: ListedAction[],
): Promise<ListedAction[]> => {
  const deadline = Date.now() + MENU_WAIT_MS
  const known = new Set(before.map(({ name }) => name))
  let actions = await listActions(page)
  let unchanged = 0
  // shortcut: a fetch landing over 600ms after the menu already showed
  // something new is missed; track its requests if that turns up.
  while (Date.now() < deadline) {
    await page.waitForTimeout(STABLE_INTERVAL_MS)
    const next = await listActions(page)
    unchanged =
      JSON.stringify(next) === JSON.stringify(actions) ? unchanged + 1 : 0
    actions = next
    if (unchanged >= 2 && actions.some(({ name }) => !known.has(name))) break
  }
  return actions
}
