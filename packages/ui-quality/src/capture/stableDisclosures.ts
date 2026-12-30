import { DISCLOSURE_BUTTONS } from '@/capture/DISCLOSURE_BUTTONS.js'
import { failWhenHung } from '@/capture/failWhenHung.js'
import { hangLimitOf } from '@/capture/hangLimitOf.js'
import { interactWithRoute } from '@/capture/interactWithRoute.js'
import { isFatalCaptureError } from '@/capture/isFatalCaptureError.js'
import { openRouteFresh } from '@/capture/openRouteFresh.js'
import { positionalDisclosure } from '@/capture/positionalDisclosure.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import type { ProbeResult } from '@/model/ProbeResult.js'

/**
 * The route's disclosures, loaded a second time to see which keep their
 * selector. An id generated on every load is gone by the time the button is
 * opened, so such a button is named by its position among the disclosure
 * buttons of the main region, which is also the same from one run to the next.
 */
export const stableDisclosures = async (
  { page, route, screen, probe, ...request }: ScreenRequest,
  disclosures: string[],
): Promise<string[]> => {
  if (disclosures.length === 0) return disclosures
  try {
    const reloaded = await failWhenHung(
      page,
      hangLimitOf(request.axe),
      async (): Promise<ProbeResult> => {
        await openRouteFresh(page, route, request)
        await interactWithRoute(page, route, screen)
        return page.evaluate(`(${probe})(${JSON.stringify(route.main)})`)
      },
    )
    const buttons = page.locator(route.main).first().locator(DISCLOSURE_BUTTONS)
    const named: string[] = []
    for (const [index, selector] of disclosures.entries()) {
      const now = reloaded.disclosures[index]
      named.push(
        reloaded.disclosures.includes(selector) || !now
          ? selector
          : await positionalDisclosure(buttons, now),
      )
    }
    return named
  } catch (error) {
    // Opening each one reports what is wrong with the route.
    if (isFatalCaptureError(page, error)) throw error
    return disclosures
  }
}
