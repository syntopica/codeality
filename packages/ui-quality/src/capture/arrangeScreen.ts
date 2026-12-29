import type { Page } from 'playwright'

import { stressRows } from '@/capture/stressRows.js'
import { toggleRows } from '@/capture/toggleRows.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import type { Screen } from '@/model/Screen.js'

/** Puts the page in the state the screen is measured in: extreme values in its rows, or rows ticked. */
export const arrangeScreen = async (
  page: Page,
  main: string,
  { selection, stress }: Screen,
): Promise<Pick<PageSnapshot, 'stressed' | 'selectionWrote'>> => ({
  stressed: await stressRows(page, main, stress),
  selectionWrote: selection ? await toggleRows(page, main, selection) : false,
})
