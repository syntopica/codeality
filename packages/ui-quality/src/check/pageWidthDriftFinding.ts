import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import type { Finding } from '@/model/Finding.js'
import { viewportLabel } from '@/model/viewportLabel.js'
import { runFinding } from '@/report/runFinding.js'
import { pageColumnWidth } from '@/rules/pageColumnWidth.js'

/**
 * Opt-in, through `enable: ["page-width-drift"]`: one finding for the run when
 * its routes set their content in columns of different widths, so the page
 * jumps on every navigation. Many products give a form a narrower column than
 * a table on purpose. Compared at the first viewport, the widest route first.
 */
export const pageWidthDriftFinding = (
  captured: CapturedScreen[],
  enabled: string[],
): Finding | null => {
  const [first] = captured
  if (!first || !enabled.includes('page-width-drift')) return null
  const label = viewportLabel(first.snapshot.screen.viewport)
  const routeByWidth = new Map<number, string>()
  for (const { snapshot } of captured) {
    if (viewportLabel(snapshot.screen.viewport) !== label) continue
    const width = pageColumnWidth(snapshot)
    if (width !== null && !routeByWidth.has(width))
      routeByWidth.set(width, snapshot.screen.route)
  }
  if (routeByWidth.size < 2) return null
  const widths = [...routeByWidth].toSorted(([a], [b]) => b - a)
  return runFinding(
    {
      rule: 'page-width-drift',
      severity: 'error',
      message: `pages set their content in ${String(widths.length)} widths at ${label} (${widths.map(([width, route]) => `${String(width)}px on ${route}`).join(', ')}); give every page one column`,
      subject: 'main',
      identity: 'width',
    },
    first.snapshot.screen,
  )
}
