import type { Page } from 'playwright'

import { markRowCheckboxes } from '@/capture/markRowCheckboxes.js'
import { toggleRows } from '@/capture/toggleRows.js'

/**
 * Unticks the rows of a screen measured with some ticked, and says how many
 * rows of a screen at rest can be ticked: 0 when the main list arrives with
 * one ticked, as settings do.
 */
export const selectableRowsOf = async (
  page: Page,
  main: string,
  ticked: number | undefined,
): Promise<number> => {
  if (ticked) {
    await toggleRows(page, main, ticked)
    return 0
  }
  const boxes = await markRowCheckboxes(page, main).catch(() => null)
  return boxes && !boxes.ticked ? boxes.count : 0
}
