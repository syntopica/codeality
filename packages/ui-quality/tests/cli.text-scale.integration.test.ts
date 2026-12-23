import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui viewports[].textScale', () => {
  it('enlarges rem text and reports the page that ignores it', async () => {
    const viewport = { width: 1280, height: 800 }
    const findings = await fixtureFindings({
      routes: ['/text-px.html', '/text-rem.html'],
      viewports: [viewport, { ...viewport, textScale: 2 }],
      colorSchemes: ['light'],
    })
    const ignored = findings.filter(({ rule }) => rule === 'text-scale-ignored')
    expect(ignored).toHaveLength(1)
    expect(ignored[0]?.message).toContain(
      '1 screens look the same with larger text (/text-px.html)',
    )
  }, 120_000)
})
