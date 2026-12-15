import { describe, expect, it } from 'vitest'

import { compareSemver } from '../../src/versions/compareSemver.mjs'

describe('compareSemver', () => {
  it('orders by major, minor, patch numerically', () => {
    expect(compareSemver('0.10.0', '0.9.9')).toBe(1)
    expect(compareSemver('1.2.3', '1.2.3')).toBe(0)
    expect(compareSemver('v1.2.3', '1.2.4')).toBe(-1)
  })

  it('puts a prerelease below its release', () => {
    expect(compareSemver('2.0.0-rc.1', '2.0.0')).toBe(-1)
    expect(compareSemver('2.0.0', '2.0.0-rc.1')).toBe(1)
    expect(compareSemver('2.0.0-rc.2', '2.0.0-rc.10')).toBe(-1)
  })
})
