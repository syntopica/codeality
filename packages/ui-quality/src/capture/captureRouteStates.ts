import type { CaptureRun } from '@/capture/CaptureRun.js'
import { captureSelections } from '@/capture/captureSelections.js'
import { captureStressed } from '@/capture/captureStressed.js'
import { captureWithRetry } from '@/capture/captureWithRetry.js'
import { recordCapture } from '@/capture/recordCapture.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import { stableDisclosures } from '@/capture/stableDisclosures.js'

/**
 * The route at rest, then each disclosure replayed from it, without exploring
 * nested states, then its main list with one row and with several ticked, then, when asked,
 * with extreme values in its rows.
 */
export const captureRouteStates = async (
  run: CaptureRun,
  request: ScreenRequest,
): Promise<void> => {
  const base = await captureWithRetry(request)
  recordCapture(run, request.route, request.screen, base)
  if (typeof base === 'string' || base.interactionFailures.length) return
  for (const disclosure of await stableDisclosures(request, base.disclosures)) {
    const screen = { ...request.screen, disclosure }
    const expanded = await captureWithRetry({
      ...request,
      screen,
      exercise: false,
    })
    recordCapture(run, request.route, screen, expanded)
  }
  await captureSelections(run, request, base.selectableRows ?? 0)
  if (request.stress) await captureStressed(run, request)
}
