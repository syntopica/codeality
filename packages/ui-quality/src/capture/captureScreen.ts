import { arrangeScreen } from '@/capture/arrangeScreen.js'
import { auditWithoutConsoleNoise } from '@/capture/auditWithoutConsoleNoise.js'
import { disruptiveChecksOf } from '@/capture/disruptiveChecksOf.js'
import { exerciseScreen } from '@/capture/exerciseScreen.js'
import { fileDigest } from '@/capture/fileDigest.js'
import { interactWithRoute } from '@/capture/interactWithRoute.js'
import { openRouteFresh } from '@/capture/openRouteFresh.js'
import { readProbedPage } from '@/capture/readProbedPage.js'
import { recordConsoleErrors } from '@/capture/recordConsoleErrors.js'
import { recordFailedImages } from '@/capture/recordFailedImages.js'
import { recordRequests } from '@/capture/recordRequests.js'
import { reloadedReadingsOf } from '@/capture/reloadedReadingsOf.js'
import { retimeSlowRequests } from '@/capture/retimeSlowRequests.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import { screenshotScreen } from '@/capture/screenshotScreen.js'
import { selectableRowsOf } from '@/capture/selectableRowsOf.js'
import { sharedPartsOf } from '@/capture/sharedPartsOf.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'
import type { ProbeResult } from '@/model/ProbeResult.js'

/** Loads one route in an open page and measures it. */
export const captureScreen = async (
  asked: ScreenRequest,
): Promise<PageSnapshot> => {
  const { page, route, screen, screensDir, probe, exercise, ...rest } = asked
  const { slowRequestMs, axe: axeConfig, ...request } = rest
  const consoleLog = recordConsoleErrors(page)
  const load = recordRequests(page)
  const imageLog = recordFailedImages(page)
  const layoutShift = await openRouteFresh(page, route, request)
  const interactionFailures = await interactWithRoute(page, route, screen)
  const arranged = await arrangeScreen(page, route.main, screen, request.hold)
  const screenshot = await screenshotScreen(page, screensDir, route, screen)
  const axe = await auditWithoutConsoleNoise(page, axeConfig, consoleLog)
  const probed: ProbeResult = await page.evaluate(
    `(${probe})(${JSON.stringify(route.main)})`,
  )
  imageLog.stop()
  const parts = await sharedPartsOf(asked)
  const reading = await readProbedPage(page, probe, route.main)
  const rows = await selectableRowsOf(page, route.main, screen, request.hold)
  load.ignoreNew()
  const behaviour = exercise ? await exerciseScreen(page, route) : []
  consoleLog.stop()
  load.stop()
  // After the recorders stop: the failures it injects are not the site's.
  const disrupted = exercise
    ? await disruptiveChecksOf(page, route, request.baseUrl, asked.feedback)
    : { behaviour: [] }
  const requests = await retimeSlowRequests(page, load.requests, slowRequestMs)
  const reloaded = await reloadedReadingsOf(asked)
  return {
    ...probed,
    ...arranged,
    screen,
    axe,
    screenshot,
    screenshotDigest: fileDigest(screenshot),
    consoleErrors: consoleLog.errors,
    interactionFailures,
    requests,
    ...disrupted,
    behaviour: [...behaviour, ...disrupted.behaviour],
    layoutShift,
    failedImages: imageLog.urls,
    selectableRows: rows,
    ...parts,
    ...reading,
    ...reloaded,
  }
}
