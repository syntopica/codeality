import type { CaptureRun } from '@/capture/CaptureRun.js'
import { captureWithRetry } from '@/capture/captureWithRetry.js'
import { recordCapture } from '@/capture/recordCapture.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'

/** Replay each disclosure from the initial route, without exploring nested states. */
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
}
