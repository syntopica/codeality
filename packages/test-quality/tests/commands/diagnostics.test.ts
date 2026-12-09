import { expect, it, vi } from 'vitest'

import { runCli } from '@/cli/runCli.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'
import { vitestRun } from '@tests/commands/vitestRun.js'

it('benchmarks the exact cache targets and doctor files requested, with exit evidence', async () => {
  const io = commandIoFor(
    {},
    [{ file: '/repo/a.test.ts', project: '', environment: 'node' }],
    [vitestRun({})],
  )
  io.toolCacheTimings = vi.fn(() => [
    { seconds: 1, exitCode: 1, loadBefore: 1, loadAfter: 2 },
    { seconds: 0.1, exitCode: 1, loadBefore: 1, loadAfter: 2 },
  ])
  io.vitestDoctor = vi.fn(() => ({
    name: 'vitest-doctor',
    message: 'subset',
    evidence: ['measuring A... failed'],
  }))
  expect(
    await runCli(
      [
        'measure',
        '--lint-targets',
        '["src","test"]',
        '--format-targets',
        '.',
        '--doctor-subset',
        'a.test.ts',
      ],
      io,
    ),
  ).toBe(0)
  expect(io.toolCacheTimings).toHaveBeenCalledWith('/repo', 'eslint', [
    'src',
    'test',
  ])
  expect(io.toolCacheTimings).toHaveBeenCalledWith('/repo', 'prettier', ['.'])
  expect(io.vitestDoctor).toHaveBeenCalledWith('/repo', ['/repo/a.test.ts'])
  expect(io.out.join('')).toContain('warm 0.10 s, exit 1')
})
it('refuses a directory as the doctor subset', async () => {
  const io = commandIoFor({}, [], [vitestRun({})])
  expect(await runCli(['measure', '--doctor-subset', '.'], io)).toBe(2)
})

it('check reads literal delays from each discovered test file once', async () => {
  const file = { file: '/repo/a.test.ts', project: 'node', environment: 'node' }
  const io = commandIoFor(
    { [file.file]: "test('wait', async () => {await sleep(1400)})" },
    [file, { ...file, project: 'other' }],
    [],
  )
  await runCli(['check', '--json'], io)
  const report = JSON.parse(io.out.join('')) as {
    observations: { name: string; evidence: string[] }[]
  }
  expect(
    report.observations.find((entry) => entry.name === 'real-sleep-candidates')
      ?.evidence,
  ).toEqual(['/repo/a.test.ts:1: sleep(1400 ms)'])
})
