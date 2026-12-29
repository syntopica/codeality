import type { Page } from 'playwright'

import { failWrites } from '@/capture/failWrites.js'
import type { PageWriteFailure } from '@/capture/PageWriteFailure.js'
import { parkPage } from '@/capture/parkPage.js'

/**
 * Fails every write while a page is used. Stopping leaves the page on
 * about:blank and closes what it opened: the block on writes is lifted only
 * once nothing is open that could still send one.
 */
export const failPageWrites = async (page: Page): Promise<PageWriteFailure> => {
  const context = page.context()
  const opened: Page[] = []
  const onOpened = (window: Page): void => {
    opened.push(window)
  }
  context.on('page', onOpened)
  const writes = await failWrites(context)
  return {
    attempted: writes.attempted,
    openedWindow: () => opened.length > 0,
    stop: async () => {
      await parkPage(page)
      await Promise.allSettled(opened.map(async (window) => window.close()))
      context.off('page', onOpened)
      await writes.stop()
    },
  }
}
