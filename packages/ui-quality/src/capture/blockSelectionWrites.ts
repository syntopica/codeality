import type { Page } from 'playwright'

import { failWrites } from '@/capture/failWrites.js'
import { holdSocketFrames } from '@/capture/holdSocketFrames.js'
import { holdWorkerSocketFrames } from '@/capture/holdWorkerSocketFrames.js'
import type { InjectedFailure } from '@/capture/InjectedFailure.js'
import { parkPage } from '@/capture/parkPage.js'
import type { WriteBlock } from '@/capture/WriteBlock.js'

/**
 * Keeps writes off the server from the first tick until the page is left, so
 * one debounced past the toggle is still stopped. WebSockets are routed now,
 * before the screen loads, because a socket already open cannot be held; what
 * the page sends is dropped only while the hold is on. A worker's sockets cannot
 * be routed, so dedicated workers are muted when the hold starts. A dropped
 * frame does not count as a write: a heartbeat looks the same.
 */
export const blockSelectionWrites = async (page: Page): Promise<WriteBlock> => {
  let writes: InjectedFailure | null = null
  await holdSocketFrames(page, () => writes !== null)
  let releaseWorkers: (() => void) | undefined
  return {
    start: async () => {
      writes ??= await failWrites(page.context())
      releaseWorkers ??= await holdWorkerSocketFrames(page)
    },
    wrote: () => writes?.attempted() ?? false,
    release: async () => {
      if (!writes) return
      releaseWorkers?.()
      releaseWorkers = undefined
      await parkPage(page)
      await writes.stop()
      writes = null
    },
  }
}
