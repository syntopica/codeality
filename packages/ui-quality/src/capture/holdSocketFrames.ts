import type { Page } from 'playwright'

/**
 * Drops what the page sends over a WebSocket while `holding` returns true. Only
 * sockets opened after this call are routed, and a later call on the same page
 * takes them over. Sockets of workers are not reached.
 */
export const holdSocketFrames = async (
  page: Page,
  holding: () => boolean,
): Promise<void> => {
  await page.routeWebSocket(/.*/, (socket) => {
    const server = socket.connectToServer()
    socket.onMessage((message) => {
      if (!holding()) server.send(message)
    })
  })
}
