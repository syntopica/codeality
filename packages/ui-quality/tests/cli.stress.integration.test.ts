import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const routes = ['/stress.html', '/stress-wraps.html']
const viewports = [{ width: 390, height: 844 }]

describe('codeality-ui stress pass', () => {
  it('reports what an extreme value breaks and names it', async () => {
    const findings = await fixtureFindings({ routes, viewports, stress: true })
    const overflow = findings.filter(
      ({ rule }) => rule === 'horizontal-overflow',
    )
    expect(overflow.map(({ route }) => route)).toEqual(['/stress.html'])
    expect(overflow[0]?.screens).toContain(
      '390x844 light stressed unbroken word',
    )
    expect(overflow[0]?.message).toContain('written into a row')
  }, 180_000)

  it('changes nothing without the option', async () => {
    const findings = await fixtureFindings({ routes, viewports })
    expect(
      findings.filter(({ rule }) => rule === 'horizontal-overflow'),
    ).toEqual([])
    expect(findings.flatMap(({ screens }) => screens).join()).not.toContain(
      'stressed',
    )
  }, 120_000)
})
