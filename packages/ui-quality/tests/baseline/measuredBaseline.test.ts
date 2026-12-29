import { describe, expect, it } from 'vitest'

import { classifyRun } from '@/baseline/classifyRun.js'
import { recordedMeasurements } from '@/baseline/recordedMeasurements.js'
import { renderClassified } from '@/baseline/renderClassified.js'
import { UI_MEASUREMENT_POLICY } from '@/baseline/UI_MEASUREMENT_POLICY.js'
import type { Finding } from '@/model/Finding.js'
import { classifyFindings } from '@syntopica/gate-kit/classifyFindings'

const overflow = (observed: number): Finding => ({
  rule: 'horizontal-overflow',
  severity: 'error',
  route: '/',
  screens: ['390x844 light'],
  message: 'm',
  subject: 'html',
  fingerprint: 'f',
  measurements: [
    {
      metric: 'overflow-excess-px/v1',
      observed,
      threshold: 1,
      screen: '390x844 light',
    },
  ],
})

const accepted = (finding: Finding) => ({
  schemaVersion: 1 as const,
  toolVersion: '1',
  entries: [finding.fingerprint],
  measurements: recordedMeasurements([finding]),
})

describe('measured UI baseline', () => {
  it('records each screen measurement under the fingerprint', () => {
    expect(recordedMeasurements([overflow(37)])).toEqual({
      f: [
        {
          metric: 'overflow-excess-px/v1',
          context: '390x844 light',
          observed: 37,
        },
      ],
    })
  })

  it('fails a baselined overflow that grew past the pixel tolerance', () => {
    const baseline = accepted(overflow(37))
    expect(
      classifyFindings([overflow(38)], baseline, UI_MEASUREMENT_POLICY).new,
    ).toEqual([])
    const grown = classifyFindings(
      [overflow(200)],
      baseline,
      UI_MEASUREMENT_POLICY,
    )
    expect(grown.worsened).toHaveLength(1)
    expect(renderClassified(grown, baseline)).toMatch(
      /^1 new \(1 worse than recorded\), 0 known, 0 resolved\n/u,
    )
  })

  it('names each screen that rose with the recorded and current value', () => {
    const wide = (desktop: number): Finding => {
      const [phone] = overflow(134).measurements ?? []
      return {
        ...overflow(134),
        measurements: phone
          ? [phone, { ...phone, screen: '1440x900 light', observed: desktop }]
          : [],
      }
    }
    const baseline = accepted(overflow(134))
    const text = renderClassified(classifyRun([wide(1560)], baseline), baseline)
    expect(text).toContain(
      '    worse at 1440x900 light: 0 -> 1560 (overflow-excess-px/v1)',
    )
    expect(text).not.toContain('worse at 390x844')
  })

  it('compares a renamed disclosure with the screen without it', () => {
    const open = (id: string, observed: number): Finding => {
      const [closed] = overflow(37).measurements ?? []
      const screen = `390x844 light disclosure [aria-controls="${id}"]`
      return {
        ...overflow(37),
        measurements: closed ? [closed, { ...closed, screen, observed }] : [],
      }
    }
    const baseline = accepted(open('radix-:r1:', 37))
    expect(classifyRun([open('radix-:r3:', 37)], baseline).new).toEqual([])
    expect(
      classifyRun([open('radix-:r3:', 90)], baseline).worsened,
    ).toHaveLength(1)
  })

  it('compares a ticked screen with the screen at rest', () => {
    const ticked = (observed: number): Finding => {
      const [rest] = overflow(37).measurements ?? []
      const rows = ['ticked 1 row', 'ticked 3 rows']
      return {
        ...overflow(37),
        measurements: rest
          ? [
              rest,
              ...rows.map((state) => ({
                ...rest,
                screen: `390x844 light ${state}`,
                observed,
              })),
            ]
          : [],
      }
    }
    const baseline = accepted(overflow(37))
    expect(classifyRun([ticked(37)], baseline).new).toEqual([])
    expect(classifyRun([ticked(90)], baseline).worsened).toHaveLength(1)
  })

  it('records nothing for an unmeasured finding', () => {
    const { measurements: _, ...unmeasured } = overflow(1)
    expect(recordedMeasurements([unmeasured])).toEqual({})
  })
})
