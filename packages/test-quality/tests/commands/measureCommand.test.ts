import { describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'
import { vitestRun } from '@tests/commands/vitestRun.js'

describe('measure --coverage-overhead', () => {
  it('reruns with coverage on when the first run had none, and reports the extra time', async () => {
    const io = commandIoFor(
      {},
      [],
      [
        vitestRun({ wallSeconds: 10 }),
        vitestRun({ wallSeconds: 15, stdout: ' Coverage report from v8\n' }),
      ],
    )
    expect(await runCli(['measure', '--coverage-overhead'], io)).toBe(0)
    expect(io.vitestArgs[1]).toEqual(
      expect.arrayContaining([
        '--coverage.enabled=true',
        '--coverage.thresholds.autoUpdate=false',
      ]),
    )
    expect(io.out.join('')).toMatch(
      /coverage-overhead: coverage adds 5\.0 s \(50%\)/,
    )
  })
  it('turns coverage off in the rerun when the first run collected it', async () => {
    const io = commandIoFor(
      {},
      [],
      [
        vitestRun({ wallSeconds: 12, stdout: ' Coverage report from v8\n' }),
        vitestRun({ wallSeconds: 10 }),
      ],
    )
    await runCli(['measure', '--coverage-overhead'], io)
    expect(io.vitestArgs[1]).toContain('--coverage.enabled=false')
    expect(io.out.join('')).toMatch(/coverage adds 2\.0 s \(20%\)/)
  })
  it('runs once and lists obsolete snapshots as a failing finding', async () => {
    const io = commandIoFor(
      {},
      [],
      [
        vitestRun({
          stdout: '  Snapshots  2 obsolete\n             ↳ a.test.ts\n',
        }),
      ],
    )
    expect(await runCli(['measure'], io)).toBe(1)
    expect(io.vitestArgs).toHaveLength(1)
    expect(io.out.join('')).toMatch(/error obsolete-snapshots/)
  })
})
