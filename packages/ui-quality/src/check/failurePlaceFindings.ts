import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import type { Finding } from '@/model/Finding.js'
import { runFinding } from '@/report/runFinding.js'

/**
 * Opt-in: one finding for the run when its failed submits are told in more
 * than one place, naming the screens that differ from most of them.
 */
export const failurePlaceFindings = (
  captured: CapturedScreen[],
  enabled: string[],
): Finding[] => {
  if (!enabled.includes('action-feedback-place')) return []
  const told = captured.filter(({ snapshot }) => snapshot.failurePlace)
  const count = (place: string | undefined): number =>
    told.filter(({ snapshot }) => snapshot.failurePlace === place).length
  const [usual] = told.toSorted(
    (a, b) => count(b.snapshot.failurePlace) - count(a.snapshot.failurePlace),
  )
  const odd = told.filter(
    ({ snapshot }) => snapshot.failurePlace !== usual?.snapshot.failurePlace,
  )
  const [first] = odd
  if (!usual || !first) return []
  const places = odd.map(
    ({ snapshot }) =>
      `${String(snapshot.failurePlace)} on ${snapshot.screen.route}`,
  )
  return [
    runFinding(
      {
        rule: 'action-feedback-place',
        severity: 'error',
        message: `most failed actions are told as ${String(usual.snapshot.failurePlace)} on ${String(count(usual.snapshot.failurePlace))} screen(s), but ${places.join(', ')}: tell them in one place`,
        subject: 'failure message',
        identity: 'place',
      },
      first.snapshot.screen,
    ),
  ]
}
