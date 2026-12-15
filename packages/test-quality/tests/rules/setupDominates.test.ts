import { describe, expect, it } from 'vitest'

import { setupDominates } from '@/rules/setupDominates.js'

describe('setupDominates', () => {
  // verticagtm, 2026-12-15: the whole suite, and its node project alone.
  it('flags a run where setup outweighs the tests', () => {
    expect(
      setupDominates({
        seconds: 79,
        phases: { setup: 33, environment: 31, tests: 9 },
      }),
    ).toEqual([expect.objectContaining({ rule: 'setup-dominates' })])
    expect(
      setupDominates({ seconds: 38, phases: { setup: 58, tests: 5 } }),
    ).toEqual([expect.objectContaining({ rule: 'setup-dominates' })])
  })
  // False positives: verticagtm's node project after the fix (setup 17%),
  // a suite whose tests are the real cost, and no Duration line.
  it('passes when setup is light or tests are the cost', () => {
    expect(
      setupDominates({ seconds: 25, phases: { setup: 17, tests: 8 } }),
    ).toEqual([])
    expect(
      setupDominates({ seconds: 1, phases: { setup: 35, tests: 40 } }),
    ).toEqual([])
    expect(setupDominates(null)).toEqual([])
  })
})
