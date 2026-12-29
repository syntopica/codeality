import type { CaptureRun } from '@/capture/CaptureRun.js'
import { captureWithRetry } from '@/capture/captureWithRetry.js'
import { recordCapture } from '@/capture/recordCapture.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import { STRESS_VALUES } from '@/capture/STRESS_VALUES.js'
import type { StressName } from '@/model/StressName.js'

/** The route once per extreme value its rows can take. */
export const captureStressed = async (
  run: CaptureRun,
  request: ScreenRequest,
): Promise<void> => {
  for (const stress of Object.keys(STRESS_VALUES) as StressName[]) {
    const screen = { ...request.screen, stress }
    const outcome = await captureWithRetry({
      ...request,
      screen,
      exercise: false,
    })
    if (typeof outcome !== 'string' && outcome.stressed === null) continue
    recordCapture(run, request.route, screen, outcome)
  }
}
