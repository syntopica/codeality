import type { Page, Worker } from 'playwright'

import { muteWorkerSockets } from '@/capture/muteWorkerSockets.js'

/**
 * Drops what the dedicated workers of the page send over a WebSocket, those
 * started later included, until the returned function is called. A muted worker
 * stays muted: leaving the page ends it. Playwright gives no handle on a shared
 * worker, so its sockets are not reached.
 */
export const holdWorkerSocketFrames = async (
  page: Page,
): Promise<() => void> => {
  const mute = (worker: Worker): void => {
    void muteWorkerSockets(worker)
  }
  page.on('worker', mute)
  await Promise.all(page.workers().map(muteWorkerSockets))
  return () => {
    page.off('worker', mute)
  }
}
