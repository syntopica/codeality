import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

describe('codeality-ui tab-strip-overflow', () => {
  it('names the tabs a phone leaves out, and passes a strip that wraps or uses a menu', async () => {
    const findings = await fixtureFindings({
      viewports: [{ width: 390, height: 844, mobile: true }],
      routes: [
        { path: '/tab-strip.html' },
        { path: '/tab-strip-wraps.html' },
        { path: '/tab-strip-menu.html' },
      ],
    })
    const strips = findings.filter(({ rule }) => rule === 'tab-strip-overflow')
    expect(strips.map(({ route }) => route)).toEqual(['/tab-strip.html'])
    expect(strips[0]?.message).toContain('"Reminders"')
    expect(strips[0]?.message).not.toContain('"Summary"')
  }, 120_000)
})
