import { describe, expect, it } from 'vitest'

import { coverageOverhead } from '@/observations/coverageOverhead.js'

import { vitestRun } from '../commands/vitestRun.js'

describe('coverageOverhead', () => {
  it('reports the extra wall time when both runs exited the same way', () => {
    const [observation] = coverageOverhead(
      vitestRun({ wallSeconds: 12 }),
      vitestRun({ wallSeconds: 10 }),
    )
    expect(observation?.message).toBe(
      'coverage adds 2.0 s (20%) to the wall time',
    )
  })
  it('refuses to compare runs whose exit codes differ', () => {
    const [observation] = coverageOverhead(
      vitestRun({ wallSeconds: 1.9, exitCode: 1 }),
      vitestRun({ wallSeconds: 2.3, exitCode: 0 }),
    )
    expect(observation?.message).toMatch(/^not measured: .*exited differently/)
    expect(observation?.message).not.toMatch(/coverage adds/)
    expect(observation?.evidence).toEqual([
      'without coverage: 2.3 s, exit 0',
      'with coverage: 1.9 s, exit 1',
    ])
  })
})
