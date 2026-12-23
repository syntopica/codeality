import type { Page } from 'playwright'

import { DEFAULT_FONT_SIZES } from '@/capture/DEFAULT_FONT_SIZES.js'

/**
 * Sets the browser's default font size for the page, as a reader does in its
 * settings: rem, em and percentage sizes follow it and px sizes do not. The
 * DevTools session stays attached, since the setting belongs to it.
 */
export const scaleDefaultFont = async (
  page: Page,
  scale: number,
): Promise<void> => {
  const session = await page.context().newCDPSession(page)
  await session.send('Page.setFontSizes', {
    fontSizes: {
      standard: Math.round(DEFAULT_FONT_SIZES.standard * scale),
      fixed: Math.round(DEFAULT_FONT_SIZES.fixed * scale),
    },
  })
}
