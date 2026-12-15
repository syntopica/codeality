import { describe, expect, it } from 'vitest'

import { unusedWaivers } from '../../src/doctor/unusedWaivers.mjs'
import { finding } from './finding.mjs'

describe('unusedWaivers', () => {
  it('reports a waiver no finding matched as an exceptions:unused warning', () => {
    const used = { id: 'gate:knip', reason: 'r' }
    const stale = { id: 'gate:dupes', project: 'apps/web', reason: 'old' }
    expect(unusedWaivers([used, stale], [finding()])).toEqual([
      {
        id: 'exceptions:unused',
        subject: 'gate:dupes',
        level: 'warn',
        message:
          'waiver for `gate:dupes` (project apps/web) matches no finding',
        detail:
          'Remove it from baseline.exceptions.json, or narrow it to what it was meant to waive.',
      },
    ])
  })

  it('a waiver shadowed by a more specific one is still unused', () => {
    const broad = { id: 'gate:knip', reason: 'broad' }
    const narrow = { id: 'gate:knip', project: '.', reason: 'narrow' }
    expect(
      unusedWaivers([broad, narrow], [finding()]).map((f) => f.subject),
    ).toEqual(['gate:knip'])
  })
})
