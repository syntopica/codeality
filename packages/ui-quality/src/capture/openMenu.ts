import type { Page } from 'playwright'

import { listActions } from '@/capture/listActions.js'
import type { ListedAction } from '@/capture/ListedAction.js'
import { MAX_MENUS_OPENED } from '@/capture/MAX_MENUS_OPENED.js'
import { menuActionsOf } from '@/capture/menuActionsOf.js'
import { menuKeyOf } from '@/capture/menuKeyOf.js'
import type { MenuSearch } from '@/capture/MenuSearch.js'

/**
 * Opens one menu and notes what it shows, opening in turn the sections that
 * appeared with it, as those of a drawer do, before anything closes it.
 */
export const openMenu = async (
  page: Page,
  menu: ListedAction,
  before: ListedAction[],
  search: MenuSearch,
): Promise<void> => {
  search.opened.add(menuKeyOf(menu))
  try {
    await page
      .locator(`[data-codeality-opener="${String(menu.opener)}"]`)
      .click({ timeout: 1000 })
  } catch {
    // A covered or vanished opener shows nothing; the rest are still tried.
    return
  }
  let shown = await menuActionsOf(page, before)
  const earlier = new Set(before.map((action) => menuKeyOf(action)))
  // A button that led elsewhere shows another screen, not a menu of this one.
  while (page.url() === search.address) {
    for (const { name } of shown) search.names.add(name)
    const nested = shown.find(
      (action) =>
        action.opener !== null &&
        !earlier.has(menuKeyOf(action)) &&
        !search.opened.has(menuKeyOf(action)),
    )
    if (!nested || search.opened.size >= MAX_MENUS_OPENED) return
    await openMenu(page, nested, shown, search)
    shown = await listActions(page)
  }
}
