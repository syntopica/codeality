import type { Page } from 'playwright'

import { barActionsOf } from '@/capture/barActionsOf.js'
import { clickThrough } from '@/capture/clickThrough.js'
import { gotoSettled } from '@/capture/gotoSettled.js'
import { markRowCheckboxes } from '@/capture/markRowCheckboxes.js'
import { MAX_SELECTED_ROWS } from '@/capture/MAX_SELECTED_ROWS.js'
import type { OpenedSelection } from '@/capture/OpenedSelection.js'
import { toggleRows } from '@/capture/toggleRows.js'
import type { WriteBlock } from '@/capture/WriteBlock.js'
import type { RouteConfig } from '@/config/RouteConfig.js'

/**
 * Loads the route and ticks rows of its main list. Says how many are ticked
 * and which buttons that brought up; none when the list cannot be selected or
 * ticking it writes, as settings do. Writes stay on hold after the first tick.
 */
export const openSelection = async (
  page: Page,
  { path, main, click, waitFor }: RouteConfig,
  baseUrl: string,
  hold: WriteBlock,
): Promise<OpenedSelection> => {
  const none = { ticked: 0, actions: [], all: [] }
  await gotoSettled(page, baseUrl + path)
  if (waitFor) await page.locator(waitFor).first().waitFor()
  await clickThrough(page, click)
  const boxes = await markRowCheckboxes(page, main)
  if (boxes.ticked || boxes.count < 2) return none
  const atRest = new Set(await barActionsOf(page))
  const ticked = Math.min(boxes.count, MAX_SELECTED_ROWS)
  if (await toggleRows(page, main, ticked, hold)) return none
  const all = await barActionsOf(page)
  await markRowCheckboxes(page, main)
  return { ticked, all, actions: all.filter((name) => !atRest.has(name)) }
}
