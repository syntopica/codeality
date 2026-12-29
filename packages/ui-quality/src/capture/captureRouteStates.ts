import type { CaptureRun } from '@/capture/CaptureRun.js'
import { captureWithRetry } from '@/capture/captureWithRetry.js'
import { recordCapture } from '@/capture/recordCapture.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'

/**
 * The route at rest, then each disclosure replayed from it, without exploring
 * nested states, then its main list with one row and with several ticked.
 */
export const captureRouteStates = async (
  run: CaptureRun,
  request: ScreenRequest,
): Promise<void> => {
  const base = await captureWithRetry(request)
  recordCapture(run, request.route, request.screen, base)
  if (typeof base === 'string' || base.interactionFailures.length) return
  for (const disclosure of base.disclosures) {
    const screen = { ...request.screen, disclosure }
    const expanded = await captureWithRetry({
      ...request,
      screen,
      exercise: false,
    })
    recordCapture(run, request.route, screen, expanded)
  }
  const rows = base.selectableRows ?? 0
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
