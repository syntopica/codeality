import { expect, it } from 'vitest'

import { shardingHint } from '@/observations/shardingHint.js'
import { vitestRun } from '@tests/commands/vitestRun.js'

it('suggests a benchmark only for long successful unsharded runs with multiple files', () => {
  const file = { name: 'a', status: 'passed', startTime: 0, endTime: 1 }
  const run = vitestRun({
    wallSeconds: 357,
    report: { testResults: [file, { ...file, name: 'b' }] },
  })
  expect(shardingHint(run, [], {})[0]?.name).toBe('ci-sharding-candidate')
  expect(shardingHint({ ...run, wallSeconds: 300 }, [], {})).toEqual([])
  expect(shardingHint({ ...run, exitCode: 1 }, [], {})).toEqual([])
  expect(shardingHint(run, ['--shard', '1/2'], {})).toEqual([])
  expect(shardingHint(run, [], { ci: 'vitest run --shard=1/2' })).toEqual([])
})
