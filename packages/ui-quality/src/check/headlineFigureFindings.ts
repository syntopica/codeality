import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import type { Finding } from '@/model/Finding.js'
import { toFinding } from '@/report/toFinding.js'

/**
 * A headline figure that is blank on most sample records of a route. One
 * record with a zero is right; the same zero on most of them is a panel that
 * shows nothing to the people who open it.
 */
export const headlineFigureFindings = (captured: CapturedScreen[]): Finding[] =>
  captured.flatMap(({ snapshot }) => {
    const { samples = [], screen } = snapshot
    if (samples.length < 3) return []
    const labels = new Set(samples.flat().map(({ label }) => label))
    return [...labels].flatMap((label) => {
      const blank = samples.filter((figures) =>
        figures.some((figure) => figure.label === label && figure.blank),
      ).length
      if (blank * 2 <= samples.length) return []
      return [
        toFinding(
          {
            rule: 'headline-figure-blank',
            severity: 'error',
            message: `"${label}" shows 0, a dash or nothing on ${String(blank)} of ${String(samples.length)} sample records`,
            subject: label,
            identity: label,
          },
          screen,
        ),
      ]
    })
  })
