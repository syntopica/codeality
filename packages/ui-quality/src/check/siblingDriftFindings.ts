import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import { isSameSibling } from '@/check/isSameSibling.js'
import { SIBLING_ASPECTS } from '@/check/SIBLING_ASPECTS.js'
import type { SiblingReading } from '@/check/SiblingReading.js'
import { usualSibling } from '@/check/usualSibling.js'
import type { Finding } from '@/model/Finding.js'
import { toFinding } from '@/report/toFinding.js'

/**
 * Compares the shared parts of each group of sibling routes and reports each
 * one that differs from most. Parts are read at the first viewport and scheme.
 * A part a screen does not have is not compared.
 */
export const siblingDriftFindings = (
  captured: CapturedScreen[],
  groups: string[][],
): Finding[] =>
  groups.flatMap((group) => {
    const screens = group.flatMap(
      (path) =>
        captured.find(
          ({ snapshot }) => snapshot.parts && snapshot.screen.route === path,
        ) ?? [],
    )
    return SIBLING_ASPECTS.flatMap(({ key, label, tolerance }) => {
      const readings = screens.flatMap<SiblingReading>(({ snapshot }) => {
        const value = snapshot.parts?.[key] ?? null
        return value === null ? [] : [{ route: snapshot.screen.route, value }]
      })
      const usual = usualSibling(readings, tolerance)
      if (!usual) return []
      return screens.flatMap(({ snapshot }) => {
        const own = readings.find(
          ({ route }) => route === snapshot.screen.route,
        )
        if (!own || isSameSibling(own, usual, tolerance)) return []
        return toFinding(
          {
            rule: 'sibling-drift',
            severity: 'error',
            message: `the ${label} differs from its sibling ${usual.route}: "${String(own.value)}" here, "${String(usual.value)}" there`,
            subject: key,
            identity: key,
          },
          snapshot.screen,
        )
      })
    })
  })
