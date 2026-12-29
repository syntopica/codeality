import { join } from 'node:path'

import type { Page } from 'playwright'

import { awaitFonts } from '@/capture/awaitFonts.js'
import { screenshotName } from '@/capture/screenshotName.js'
import type { Screen } from '@/model/Screen.js'

/**
 * Captures the whole page once its fonts are in, returning the file: from its
 * top, unless `keepScroll` asks to keep a scrolled or hovered state.
 */
export const screenshotPage = async (
  page: Page,
  screensDir: string,
  screen: Screen,
  keepScroll: boolean,
): Promise<string> => {
  await awaitFonts(page)
  // A page that scrolls itself (a chat opening on its last message) would
  // stitch its sticky header into the middle of a full-page capture.
  if (!keepScroll) await page.evaluate('window.scrollTo(0, 0)')
  const screenshot = join(screensDir, screenshotName(screen))
  await page.screenshot({ path: screenshot, fullPage: true })
  return screenshot
}
