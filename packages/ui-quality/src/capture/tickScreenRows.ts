import type { Page } from 'playwright'

import { toggleRows } from '@/capture/toggleRows.js'
import type { Screen } from '@/model/Screen.js'

/** Ticks the rows a screen is measured with; false on a screen at rest. */
export const tickScreenRows = async (
  page: Page,
  main: string,
  { selection }: Screen,
): Promise<boolean> => (selection ? toggleRows(page, main, selection) : false)
