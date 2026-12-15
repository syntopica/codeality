import { describe, expect, it } from 'vitest'

import { rangeAdmits } from '../../src/npm/rangeAdmits.mjs'

describe('rangeAdmits', () => {
  it('caret follows the leftmost non-zero part', () => {
    expect(rangeAdmits('^0.8.0', '0.8.1')).toBe(true)
    expect(rangeAdmits('^0.8.0', '0.9.0')).toBe(false)
    expect(rangeAdmits('^1.2.0', '1.9.0')).toBe(true)
    expect(rangeAdmits('^1.2.0', '2.0.0')).toBe(false)
    expect(rangeAdmits('^0.0.3', '0.0.4')).toBe(false)
  })

  it('tilde, exact, >= and x ranges', () => {
    expect(rangeAdmits('~1.2.0', '1.2.9')).toBe(true)
    expect(rangeAdmits('~1.2.0', '1.3.0')).toBe(false)
    expect(rangeAdmits('1.2.0', '1.2.0')).toBe(true)
    expect(rangeAdmits('1.2.0', '1.2.1')).toBe(false)
    expect(rangeAdmits('>=1.0.0', '3.0.0')).toBe(true)
    expect(rangeAdmits('1.x', '1.5.0')).toBe(true)
    expect(rangeAdmits('*', '9.0.0')).toBe(true)
  })

  it('never admits a version below the floor, nor answers for unknown forms', () => {
    expect(rangeAdmits('^1.2.0', '1.1.0')).toBe(false)
    expect(rangeAdmits('workspace:*', '1.0.0')).toBeNull()
    expect(rangeAdmits('github:a/b', '1.0.0')).toBeNull()
    expect(rangeAdmits('^1 || ^2', '2.0.0')).toBeNull()
  })
})
