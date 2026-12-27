import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const BROKEN = '/stock-look.html'
const CLEAN = '/stock-look-clean.html'
const DEFAULT = [
  'accent-overuse',
  'emoji-icon',
  'field-edge-drift',
  'mixed-column-format',
  'mixed-column-format',
  'mixed-toggles',
  'ornament-character',
  'purple-gradient',
  'row-hover-missing',
]
const OPT_IN = [
  'page-width-drift',
  'rainbow-icons',
  'sparkle-icon',
  'stock-phrase',
  'vague-button',
]

describe('codeality-ui rules on the look of a stock template', () => {
  it('reports each sign once on the broken page and none on the clean one', async () => {
    const config = { routes: [BROKEN, CLEAN] }
    const [byDefault, enabled] = await Promise.all([
      fixtureFindings(config),
      fixtureFindings({ ...config, enable: OPT_IN }),
    ])
    expect(
      byDefault.map(({ route, rule }) => [route, rule]).toSorted(),
    ).toEqual(DEFAULT.map((rule) => [BROKEN, rule]))
    expect(enabled.map(({ route, rule }) => [route, rule]).toSorted()).toEqual(
      [...DEFAULT, ...OPT_IN].toSorted().map((rule) => [BROKEN, rule]),
    )
  }, 120_000)
})
