import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const BROKEN = '/spare-parts.html'
const CLEAN = '/spare-parts-clean.html'
const OPT_IN = ['badge-every-row', 'helper-text-every-field']

describe('codeality-ui rules on rows and fields that say too much', () => {
  it('reports the small link by itself, and badges and help when enabled', async () => {
    const config = { routes: [BROKEN, CLEAN] }
    const [byDefault, enabled] = await Promise.all([
      fixtureFindings(config),
      fixtureFindings({ ...config, enable: OPT_IN }),
    ])
    expect(byDefault.map(({ route, rule }) => [route, rule])).toEqual([
      [BROKEN, 'row-link-only'],
    ])
    expect(enabled.map(({ route, rule }) => [route, rule]).toSorted()).toEqual(
      [...OPT_IN, 'row-link-only'].map((rule) => [BROKEN, rule]),
    )
  }, 120_000)
})
