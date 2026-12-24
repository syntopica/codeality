import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import type { Finding } from '@/model/Finding.js'
import { screenLabel } from '@/model/screenLabel.js'
import { runFinding } from '@/report/runFinding.js'

/**
 * One finding for the run when a capture with larger text is byte for byte the
 * one without: the page sizes its text in px, so a reader's font setting does
 * nothing. Needs the same viewport listed without `textScale` to compare.
 */
export const textScaleIgnoredFinding = (
  captured: CapturedScreen[],
): Finding | null => {
  const digests = new Map(
    captured.map(({ snapshot }) => [
      `${snapshot.screen.route} ${screenLabel(snapshot.screen)}`,
      snapshot.screenshotDigest,
    ]),
  )
  const same = captured.filter(({ snapshot }) => {
    const { screen } = snapshot
    const { textScale, ...viewport } = screen.viewport
    return (
      textScale !== undefined &&
      digests.get(`${screen.route} ${screenLabel({ ...screen, viewport })}`) ===
        snapshot.screenshotDigest
    )
  })
  const first = same[0]
  if (!first) return null
  const routes = [...new Set(same.map(({ snapshot }) => snapshot.screen.route))]
  return runFinding(
    {
      rule: 'text-scale-ignored',
      severity: 'error',
      message: `${String(same.length)} screens look the same with larger text (${routes.slice(0, 5).join(', ')}${routes.length > 5 ? ', ...' : ''}): the reader's font setting does nothing. Size the text in rem and give html no px font size`,
      subject: 'textScale',
      identity: 'textScale',
    },
    first.snapshot.screen,
  )
}
