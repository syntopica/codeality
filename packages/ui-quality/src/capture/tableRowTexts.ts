import type { Locator } from 'playwright'

/**
 * The text of every body row on screen. Hidden rows are left out: `innerText`
 * gives the whole text of a row that is not rendered, so a search that hides
 * the other rows looked as if it kept them.
 */
export const tableRowTexts = async (table: Locator): Promise<string[]> =>
  await table.locator('tbody tr').filter({ visible: true }).allInnerTexts()
