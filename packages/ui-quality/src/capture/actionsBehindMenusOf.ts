import type { Page } from 'playwright'

import { listActions } from '@/capture/listActions.js'
import { MAX_MENUS_OPENED } from '@/capture/MAX_MENUS_OPENED.js'

/**
 * The names the screen shows, then those each of its menus shows when opened,
 * one menu per distinct name: the menus of the rows of a list hold the same.
 */
export const actionsBehindMenusOf = async (page: Page): Promise<string[]> => {
  const names = new Set<string>()
  const opened = new Set<string>()
  const address = page.url()
  while (opened.size < MAX_MENUS_OPENED && page.url() === address) {
    const actions = await listActions(page)
    for (const { name } of actions) names.add(name)
    const next = actions.find(
      ({ name, opener }) =>
        opener !== null && !opened.has(name.replaceAll(/\d+/g, '#')),
    )
    if (!next) break
    opened.add(next.name.replaceAll(/\d+/g, '#'))
    try {
      await page
        .locator(`[data-codeality-opener="${String(next.opener)}"]`)
        .click({ timeout: 1000 })
      for (const { name } of await listActions(page)) names.add(name)
      await page.keyboard.press('Escape')
    } catch {
      // A covered or vanished opener shows nothing; the rest are still tried.
    }
  }
  return [...names].filter(Boolean)
}
