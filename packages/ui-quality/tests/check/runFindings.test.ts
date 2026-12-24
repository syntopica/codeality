import { describe, expect, it } from 'vitest'

import type { CapturedScreen } from '@/capture/CapturedScreen.js'
import { schemeDuplicateFinding } from '@/check/schemeDuplicateFinding.js'
import { textScaleIgnoredFinding } from '@/check/textScaleIgnoredFinding.js'
import { routeFrom } from '@/config/routeFrom.js'
import type { Screen } from '@/model/Screen.js'
import { snapshotOf } from '@tests/snapshotOf.js'

const viewport = { width: 1440, height: 900 }
const capture = (screen: Screen): CapturedScreen => ({
  route: routeFrom(screen.route, 0),
  snapshot: snapshotOf([], { screen, screenshotDigest: screen.route }),
})
const inBothSchemes = (route: string): CapturedScreen[] => [
  capture({ route, viewport, colorScheme: 'light' }),
  capture({ route, viewport, colorScheme: 'dark' }),
]
const atBothScales = (route: string): CapturedScreen[] => [
  capture({ route, viewport, colorScheme: 'light' }),
  capture({
    route,
    viewport: { ...viewport, textScale: 2 },
    colorScheme: 'light',
  }),
]

describe('a finding of the whole run', () => {
  it.each([
    ['dark-scheme-ignored', schemeDuplicateFinding, inBothSchemes],
    ['text-scale-ignored', textScaleIgnoredFinding, atBothScales],
  ])(
    '%s keeps its fingerprint when the first route changes',
    (rule, of, at) => {
      const all = of([...at('/a'), ...at('/b')])
      const selected = of(at('/b'))
      expect(all).toMatchObject({ rule, route: '/a' })
      expect(selected).toMatchObject({ rule, route: '/b' })
      expect(selected?.fingerprint).toBe(all?.fingerprint)
    },
  )
  it('tells the two rules apart', () => {
    expect(schemeDuplicateFinding(inBothSchemes('/a'))?.fingerprint).not.toBe(
      textScaleIgnoredFinding(atBothScales('/a'))?.fingerprint,
    )
  })
})
