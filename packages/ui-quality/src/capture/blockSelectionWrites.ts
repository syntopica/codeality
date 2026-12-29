import type { Page } from 'playwright'

import { failWrites } from '@/capture/failWrites.js'
import type { InjectedFailure } from '@/capture/InjectedFailure.js'
import { parkPage } from '@/capture/parkPage.js'
import type { WriteBlock } from '@/capture/WriteBlock.js'

/**
 * Keeps writes off the server from the first tick until the page is left, so
 * one debounced past the toggle is still stopped. WebSockets are routed now,
 * before the screen loads, because a socket already open cannot be held; what
 * the page sends is dropped only while the hold is on. A dropped frame does not
 * count as a write: a heartbeat looks the same.
 */
export const blockSelectionWrites = async (page: Page): Promise<WriteBlock> => {
  let writes: InjectedFailure | null = null
  await page.routeWebSocket(/.*/, (socket) => {
    const server = socket.connectToServer()
    socket.onMessage((message) => {
      if (!writes) server.send(message)
    })
  })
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
