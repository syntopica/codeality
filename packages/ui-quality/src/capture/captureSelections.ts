import type { CaptureRun } from '@/capture/CaptureRun.js'
import { captureWithRetry } from '@/capture/captureWithRetry.js'
import { recordCapture } from '@/capture/recordCapture.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'

/** The main list with one of its `rows` ticked and with several. */
export const captureSelections = async (
  run: CaptureRun,
  request: ScreenRequest,
  rows: number,
): Promise<void> => {
  for (const selection of rows > 1 ? [1, Math.min(rows, 3)] : []) {
    const screen = { ...request.screen, selection }
    const ticked = await captureWithRetry({
      ...request,
      screen,
      exercise: false,
    })
    if (typeof ticked !== 'string' && ticked.selectionWrote) return
    recordCapture(run, request.route, screen, ticked)
  }
}
