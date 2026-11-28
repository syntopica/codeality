import { describe, expect, it } from 'vitest'

import { testDurations } from '@/measure/testDurations.js'
import { slowestTests } from '@/observations/slowestTests.js'

const REPORT = {
  testResults: [
    {
      name: '/repo/a.test.ts',
      startTime: 0,
      endTime: 1,
      status: 'passed',
      assertionResults: [
        { fullName: 'fast', status: 'passed', duration: 5 },
        { fullName: 'slow', status: 'passed', duration: 2000 },
        { fullName: 'skipped', status: 'skipped', duration: null },
      ],
    },
    { name: '/repo/b.test.ts', startTime: 0, endTime: 1, status: 'passed' },
  ],
}

describe('testDurations', () => {
  it('lists tests slowest first and skips those with no duration', () => {
    expect(testDurations(REPORT)).toEqual([
      { name: '/repo/a.test.ts > slow', seconds: 2 },
      { name: '/repo/a.test.ts > fast', seconds: 0.005 },
    ])
  })
  it('feeds the slowest-tests observation', () => {
    const [observation] = slowestTests(testDurations(REPORT), 1)
    expect(observation?.evidence).toEqual(['2.00 s /repo/a.test.ts > slow'])
  })
  it('says nothing when the report has no per-test durations', () => {
    expect(slowestTests([], 5)).toEqual([])
  })
})
