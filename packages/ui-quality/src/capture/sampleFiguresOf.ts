import { HEADLINE_FIGURES } from '@/capture/HEADLINE_FIGURES.js'
import { openRouteFresh } from '@/capture/openRouteFresh.js'
import { sampleStateReached } from '@/capture/sampleStateReached.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import type { HeadlineFigure } from '@/model/HeadlineFigure.js'
import type { PageSnapshot } from '@/model/PageSnapshot.js'

/**
 * Opens each sample record of a route, the route's own path included, and
 * reads its headline figures. A record that never reaches the route's state is
 * left out rather than read half loaded. Read once a run: records do not change with the
 * width or the colour scheme.
 */
export const sampleFiguresOf = async (
  asked: ScreenRequest,
): Promise<Pick<PageSnapshot, 'samples'>> => {
  const { page, route, screen, exercise } = asked
  const atRest = !screen.disclosure && !screen.selection && !screen.stress
  if (!exercise || !atRest || !route.samples?.length) return {}
  const samples: HeadlineFigure[][] = []
  for (const path of new Set([route.path, ...route.samples])) {
    await openRouteFresh(page, { ...route, path }, asked)
    if (!(await sampleStateReached(page, route))) continue
    samples.push(
      await page.evaluate(
        `(${HEADLINE_FIGURES})(${JSON.stringify(route.main)})`,
      ),
    )
  }
  return { samples }
}
