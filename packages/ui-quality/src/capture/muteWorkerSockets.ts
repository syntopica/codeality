import type { Worker } from 'playwright'

/**
 * Makes every WebSocket of a worker, open ones included, drop what it sends. A
 * worker that ended meanwhile sends nothing anyway.
 */
export const muteWorkerSockets = async (worker: Worker): Promise<void> => {
  await worker
    .evaluate(() => {
      WebSocket.prototype.send = () => undefined
    })
    .catch(() => undefined)
}
