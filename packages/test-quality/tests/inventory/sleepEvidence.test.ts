import { expect, it } from 'vitest'

import { sleepEvidence } from '@/inventory/sleepEvidence.js'

it('reports direct timer and promise sleeps once per location', () => {
  expect(
    sleepEvidence(
      'suite.ts',
      "import { setTimeout as wait } from 'node:timers/promises'\nawait wait(1_001); sleep(2000); setTimeout(resolve, 3000); window.setTimeout(resolve, 3001)",
    ),
  ).toHaveLength(4)
  expect(
    sleepEvidence(
      'suite.tsx',
      "<div title='sleep(2000)' />; /* sleep(9999) */ sleep(1000)",
    ),
  ).toEqual([])
  expect(
    sleepEvidence('suite.ts', 'vi.useFakeTimers(); setTimeout(resolve, 4000)'),
  ).toEqual([])
})
