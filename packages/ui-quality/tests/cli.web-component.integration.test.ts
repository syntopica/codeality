import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const blankAt = async (path: string) => {
  const findings = await fixtureFindings({ routes: [path] })
  return findings.filter(({ rule }) => rule === 'blank-route')
}

describe('a main region drawn by web components', () => {
  it('is not blank when a nested shadow root renders text', async () => {
    expect(await blankAt('/web-component.html')).toEqual([])
  }, 60_000)

  it('is blank when the shadow root renders nothing', async () => {
    expect(await blankAt('/web-component.html#empty')).toHaveLength(1)
  }, 60_000)
})
