import type { Page } from 'playwright'

import { failWrites } from '@/capture/failWrites.js'
import type { InjectedFailure } from '@/capture/InjectedFailure.js'
import { parkPage } from '@/capture/parkPage.js'
import type { WriteBlock } from '@/capture/WriteBlock.js'

/**
 * Keeps writes off the server from the first tick until the page is left, so
 * one debounced past the toggle is still stopped.
 */
export const blockSelectionWrites = (page: Page): WriteBlock => {
  let writes: InjectedFailure | null = null
  return {
    start: async () => {
      writes ??= await failWrites(page.context())
    },
    wrote: () => writes?.attempted() ?? false,
    release: async () => {
      if (!writes) return
      await parkPage(page)
      await writes.stop()
      writes = null
    },
  }
}
