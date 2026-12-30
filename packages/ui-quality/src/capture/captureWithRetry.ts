import { blockSelectionWrites } from '@/capture/blockSelectionWrites.js'
import { captureScreen } from '@/capture/captureScreen.js'
import { failWhenHung } from '@/capture/failWhenHung.js'
import { hangLimitOf } from '@/capture/hangLimitOf.js'
import { isFatalCaptureError } from '@/capture/isFatalCaptureError.js'
import { parkPage } from '@/capture/parkPage.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'

/**
 * Captures a screen, trying once more when the first attempt fails for a
 * reason of its own. A 66-route run died at route 31 on
 * `page.goto: net::ERR_ABORTED` (the dev server reloaded mid-navigation) and
 * reported nothing for the 30 it had measured. Returns the second error's
 * message when both attempts fail; fatal errors are rethrown.
 * A page that stops responding is a failure too, instead of a run that never
 * ends. Each failure parks the page on about:blank so the next attempt, or the
 * next route, starts from a page no navigation is still landing on.
 */
export const captureWithRetry = async (
  request: ScreenRequest,
): Promise<PageSnapshot | string> => {
  let message = ''
  const hold = request.screen.selection
    ? await blockSelectionWrites(request.page)
    : undefined
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const snapshot = await failWhenHung(
        request.page,
        hangLimitOf(request.axe),
        async () => captureScreen({ ...request, hold }),
      )
      // A write sent late, while the screen was measured, counts as well.
      return hold?.wrote() ? { ...snapshot, selectionWrote: true } : snapshot
    } catch (error) {
      if (isFatalCaptureError(request.page, error)) throw error
      message = error instanceof Error ? error.message : String(error)
      await parkPage(request.page)
    } finally {
      await hold?.release()
    }
  }
  return message
}
