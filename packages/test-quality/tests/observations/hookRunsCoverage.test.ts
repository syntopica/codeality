import { describe, expect, it } from 'vitest'

import { hookRunsCoverage } from '@/observations/hookRunsCoverage.js'

const SCRIPTS = {
  test: 'vitest run --coverage',
  'test:fast': 'vitest run',
  'test:off': 'vitest run --coverage.enabled=false',
  dev: 'vitest --watch --coverage',
}

describe('hookRunsCoverage', () => {
  it('notes a hook that reaches a script collecting coverage', () => {
    expect(hookRunsCoverage(['test'], SCRIPTS, 'pre-push')).toEqual([
      expect.objectContaining({
        name: 'hook-runs-coverage',
        evidence: ['test: vitest run --coverage'],
      }),
    ])
  })
  it('says nothing about a run without coverage or with it turned off', () => {
    expect(
      hookRunsCoverage(['test:fast', 'test:off', 'dev'], SCRIPTS, 'pre-push'),
    ).toEqual([])
  })
})
