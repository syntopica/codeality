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

describe('measure on a failed run', () => {
  it('fails with the end of what vitest wrote to stderr', async () => {
    const io = commandIoFor(
      {},
      [],
      [
        vitestRun({
          exitCode: 1,
          stderr: 'FAIL a.test.ts\n\nAssertionError: expected 1 to be 2\n',
        }),
      ],
    )
    expect(await runCli(['measure', '--json'], io)).toBe(1)
    expect(JSON.parse(io.out.join(''))).toMatchObject({
      findings: [
        {
          rule: 'suite-failed',
          evidence: ['FAIL a.test.ts', 'AssertionError: expected 1 to be 2'],
        },
      ],
    })
  })
  it('falls back to stdout when stderr is empty', async () => {
    const io = commandIoFor(
      {},
      [],
      [vitestRun({ exitCode: 1, stdout: 'No test files found\n' })],
    )
    expect(await runCli(['measure'], io)).toBe(1)
    expect(io.out.join('')).toContain('No test files found')
  })
})

describe('measure --top', () => {
  it.each(['abc', '-1', '0', '1.5'])(
    'rejects %s before running the suite',
    async (value) => {
      const io = commandIoFor({}, [], [vitestRun({})])
      expect(await runCli(['measure', `--top=${value}`], io)).toBe(2)
      expect(io.vitestArgs).toEqual([])
      expect(io.err.join('')).toContain('--top needs a positive integer')
    },
  )
})

describe('measure --node-candidates', () => {
  const args = ['measure', '--node-candidates']
  const file = '/repo/a.test.ts'
  const dom = { file, project: 'dom', environment: 'happy-dom' }
  const report = {
    testResults: [{ name: file, status: 'passed', startTime: 0, endTime: 1 }],
  }
  it('reports a candidate that passes in node', async () => {
    const io = commandIoFor({}, [dom], [vitestRun({}), vitestRun({ report })], {
      underNode: [{ ...dom, environment: 'node' }],
    })
    expect(await runCli(args, io)).toBe(1)
    expect(io.vitestArgs[1]).toEqual([
      '--environment',
      'node',
      '--coverage.enabled=false',
      file,
    ])
    expect(io.out.join('')).toMatch(/error dom-environment-unused/)
  })
  it('does not rerun a candidate whose project keeps its DOM', async () => {
    const io = commandIoFor({}, [dom], [vitestRun({})])
    expect(await runCli(args, io)).toBe(0)
    expect(io.vitestArgs).toHaveLength(1)
    expect(io.out.join('')).toMatch(/node-candidates-unverified: 1 candidate/)
  })
  it('leaves out a file that only matched the filter of a candidate', async () => {
    const [passed] = report.testResults
    const both = {
      testResults: [passed, { ...passed, name: `${file}x` }],
    } as typeof report
    const io = commandIoFor(
      {},
      [dom],
      [vitestRun({}), vitestRun({ report: both })],
      { underNode: [{ ...dom, environment: 'node' }] },
    )
    expect(await runCli(args, io)).toBe(1)
    expect(io.out.join('')).toContain('1 of 1 candidate files')
    expect(io.out.join('')).not.toContain(`${file}x`)
  })
  it.each([
    [
      'an unhandled error',
      '⎯⎯⎯ Unhandled Errors ⎯⎯⎯\n\nReferenceError: document is not defined\n',
      /node-rerun-failed[\s\S]*document is not defined/,
    ],
    ['only failed tests', '⎯⎯⎯ Failed Tests 1 ⎯⎯⎯\n', /dom-environment-unused/],
  ])('reads a rerun that exits 1 with %s', async (_, stderr, expected) => {
    const io = commandIoFor(
      {},
      [dom],
      [vitestRun({}), vitestRun({ exitCode: 1, report, stderr })],
      { underNode: [{ ...dom, environment: 'node' }] },
    )
    expect(await runCli(args, io)).toBe(1)
    expect(io.out.join('')).toMatch(expected)
  })
  it('fails when the rerun leaves no report', async () => {
    const io = commandIoFor(
      {},
      [dom],
      [
        vitestRun({}),
        vitestRun({ exitCode: 1, report: null, stderr: 'Startup Error\n' }),
      ],
      { underNode: [{ ...dom, environment: 'node' }] },
    )
    expect(await runCli(args, io)).toBe(1)
    expect(io.out.join('')).toMatch(/node-rerun-failed[\s\S]*Startup Error/)
  })
})
