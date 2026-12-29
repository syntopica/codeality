import type { Page } from 'playwright'

import { markRowCheckboxes } from '@/capture/markRowCheckboxes.js'
import { toggleRows } from '@/capture/toggleRows.js'
import type { WriteBlock } from '@/capture/WriteBlock.js'
import type { Screen } from '@/model/Screen.js'

/**
 * Unticks the rows of a screen measured with some ticked, and says how many
 * rows of a screen at rest can be ticked: 0 when the main list arrives with
 * one ticked, as settings do.
 */
export const selectableRowsOf = async (
  page: Page,
  main: string,
  { selection: ticked }: Screen,
  hold: WriteBlock | undefined,
): Promise<number> => {
  if (ticked && hold) {
    await toggleRows(page, main, ticked, hold)
    return 0
  }
  const boxes = await markRowCheckboxes(page, main).catch(() => null)
  return boxes && !boxes.ticked ? boxes.count : 0
}
