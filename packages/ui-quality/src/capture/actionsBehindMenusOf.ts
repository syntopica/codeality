import type { Page } from 'playwright'

import { listActions } from '@/capture/listActions.js'
import { MAX_MENUS_OPENED } from '@/capture/MAX_MENUS_OPENED.js'
import { menuKeyOf } from '@/capture/menuKeyOf.js'
import type { MenuSearch } from '@/capture/MenuSearch.js'
import { openMenu } from '@/capture/openMenu.js'

/**
 * The names the screen shows, then those each of its menus shows when opened,
 * one menu per place and name: the menus of the rows of a list hold the same.
 */
export const actionsBehindMenusOf = async (page: Page): Promise<string[]> => {
  const search: MenuSearch = {
    names: new Set(),
    opened: new Set(),
    address: page.url(),
  }
  while (
    search.opened.size < MAX_MENUS_OPENED &&
    page.url() === search.address
  ) {
    const actions = await listActions(page)
    for (const { name } of actions) search.names.add(name)
    const next = actions.find(
      (action) =>
        action.opener !== null && !search.opened.has(menuKeyOf(action)),
    )
    if (!next) break
    await openMenu(page, next, actions, search)
    await page.keyboard.press('Escape')
  }
  return [...search.names].filter(Boolean)
}
