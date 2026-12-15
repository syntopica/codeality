import { describe, expect, it } from 'vitest'

import { exitCodeFor } from '../../src/doctor/exitCodeFor.mjs'
import { finding as f } from './finding.mjs'

describe('exitCodeFor', () => {
  it('blocked error exits 1, unknown exits 0 unless strict', () => {
    expect(
      exitCodeFor([f({ severity: 'error', status: 'blocked' })], {
        strict: false,
      }),
    ).toBe(1)
    expect(
      exitCodeFor([f({ severity: 'error', status: 'unknown' })], {
        strict: false,
      }),
    ).toBe(0)
    expect(
      exitCodeFor([f({ severity: 'error', status: 'unknown' })], {
        strict: true,
      }),
    ).toBe(1)
    expect(
      exitCodeFor([f({ severity: 'warn', status: 'open' })], { strict: true }),
    ).toBe(1)
    expect(
      exitCodeFor([f({ severity: 'error', status: 'waived' })], {
        strict: true,
      }),
    ).toBe(0)
    expect(exitCodeFor([], { strict: false, incomplete: true })).toBe(3)
  })

  it('an open error exits 1, a warning or info alone exits 0', () => {
    expect(exitCodeFor([f()], { strict: false })).toBe(1)
    expect(exitCodeFor([f({ severity: 'warn' })], { strict: false })).toBe(0)
    expect(exitCodeFor([f({ severity: 'info' })], { strict: true })).toBe(0)
  })
})
