import { describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

const changed = (path: string) => [{ path, deleted: false }]

describe('affected', () => {
  it('runs the related tests and says the full gate has not run', async () => {
    const io = commandIoFor({}, [], [], {
      changed: changed('/repo/src/Button.tsx'),
      selected: [{ exitCode: 0, testFiles: 3 }],
    })
    expect(await runCli(['affected', '--base', 'origin/main'], io)).toBe(0)
    expect(io.selectedArgs).toEqual([
      [
        'related',
        '--run',
        '--passWithNoTests',
        '--coverage.enabled=false',
        '/repo/src/Button.tsx',
      ],
    ])
    expect(io.out.join('')).toMatch(
      /3 test file\(s\) passed; the full gate has not run/,
    )
  })

  it('says so when vitest wrote no report, instead of calling the changes untested', async () => {
    const io = commandIoFor({}, [], [], {
      changed: changed('/repo/src/Button.tsx'),
      selected: [{ exitCode: 0, testFiles: null }],
    })
    expect(await runCli(['affected'], io)).toBe(0)
    expect(io.out.join('')).toMatch(/wrote no JSON report/)
  })

  it('reports untested changes instead of a silent pass, and fails when vitest fails', async () => {
    const io = commandIoFor({}, [], [], {
      changed: changed('/repo/src/Leaf.tsx'),
      selected: [
        { exitCode: 0, testFiles: 0 },
        { exitCode: 1, testFiles: 2 },
      ],
    })
    expect(await runCli(['affected'], io)).toBe(0)
    expect(io.out.join('')).toMatch(
      /no test reaches src\/Leaf\.tsx; these changes are untested/,
    )
    expect(await runCli(['affected'], io)).toBe(1)
  })

  it('widens to the whole suite, and --plan prints the run without starting it', async () => {
    const io = commandIoFor({}, [], [], {
      changed: changed('/repo/vitest.setup.ts'),
    })
    expect(
      await runCli(['affected', '--plan', '--', '--project', 'node'], io),
    ).toBe(0)
    expect(io.out.join('')).toMatch(
      /whole suite, because vitest\.setup\.ts can reach every test\nvitest run --project node/,
    )
    expect(io.selectedArgs).toEqual([])
  })

  it('excludes configured task moves before widening or tracing changed files', async () => {
    const files = { '/repo/codeality-test.json': '{"ignore":["todo/**"]}' }
    const moved = [
      { path: '/repo/todo/open/t-a.json', deleted: true },
      { path: '/repo/todo/closed/t-a.json', deleted: false },
    ]
    const quiet = commandIoFor(files, [], [], { changed: moved })
    expect(await runCli(['affected'], quiet)).toBe(0)
    expect(quiet.selectedArgs).toEqual([])
    expect(quiet.out.join('')).toContain('no module changed')
    const mixed = commandIoFor(files, [], [], {
      changed: [...moved, ...changed('/repo/src/a.ts')],
    })
    expect(await runCli(['affected', '--plan'], mixed)).toBe(0)
    expect(mixed.out.join('')).toContain(
      'vitest related --run --passWithNoTests --coverage.enabled=false /repo/src/a.ts',
    )
    const removed = commandIoFor(files, [], [], {
      changed: [...moved, { path: '/repo/src/data.json', deleted: true }],
    })
    expect(await runCli(['affected', '--plan'], removed)).toBe(0)
    expect(removed.out.join('')).toContain(
      'whole suite, because src/data.json was deleted',
    )
    const invalid = commandIoFor(
      { '/repo/codeality-test.json': '{"ignore":"todo/**"}' },
      [],
      [],
    )
    expect(await runCli(['affected'], invalid)).toBe(2)
  })

  it('asks for the index with --staged, for the working tree without it', async () => {
    const io = commandIoFor({}, [], [])
    const asked: unknown[] = []
    io.changedFiles = (...args) => {
      asked.push(args)
      return []
    }
    expect(await runCli(['affected', '--staged'], io)).toBe(0)
    expect(await runCli(['affected'], io)).toBe(0)
    expect(asked).toEqual([
      ['/repo', 'HEAD', true],
      ['/repo', 'HEAD', false],
    ])
    expect(io.out).toEqual([
      'affected: no module changed in the index; no test run\n',
      'affected: no module changed since HEAD; no test run\n',
    ])
  })

  it('rejects --staged with --base', async () => {
    const io = commandIoFor({}, [], [])
    expect(await runCli(['affected', '--staged', '--base', 'HEAD'], io)).toBe(2)
    expect(io.err.join('')).toContain('cannot be combined with --base')
  })

  it('runs nothing when no module changed, and rejects a malformed config', async () => {
    const quiet = commandIoFor({}, [], [], {
      changed: changed('/repo/README.md'),
    })
    expect(await runCli(['affected'], quiet)).toBe(0)
    expect(quiet.out.join('')).toMatch(
      /not traced by the module graph: README\.md\naffected: no module changed/,
    )
    const bad = commandIoFor(
      { '/repo/codeality-test.json': '{"widen": 1}' },
      [],
      [],
    )
    expect(await runCli(['affected'], bad)).toBe(2)
    const mistyped = commandIoFor(
      { '/repo/codeality-test.json': '{"widens": ["db/**"]}' },
      [],
      [],
    )
    expect(await runCli(['affected'], mistyped)).toBe(2)
    expect(mistyped.err.join('')).toContain('unknown key "widens"')
    const broken = commandIoFor({ '/repo/codeality-test.json': '{' }, [], [])
    expect(await runCli(['affected'], broken)).toBe(2)
  })

  it('leaves coverage alone for the whole suite and when the caller sets it', async () => {
    const planned = async (path: string, ...rest: string[]) => {
      const io = commandIoFor({}, [], [], { changed: changed(path) })
      await runCli(['affected', '--plan', '--', ...rest], io)
      return io.out.join('')
    }
    expect(await planned('/repo/src/a.ts')).toContain(
      '--coverage.enabled=false',
    )
    expect(await planned('/repo/vitest.config.ts')).toMatch(/vitest run\n$/)
    for (const flag of ['--coverage', '--coverage.enabled=true'])
      expect(await planned('/repo/src/a.ts', flag)).toContain(
        `--passWithNoTests /repo/src/a.ts ${flag}\n`,
      )
  })

  it('names the deleted modules of a sibling package', async () => {
    const io = commandIoFor({}, [], [], {
      changed: [{ path: '/core/src/x.ts', deleted: true }],
    })
    expect(await runCli(['affected'], io)).toBe(0)
    expect(io.out.join('')).toBe(
      'deleted outside the project, so a test that still imports it is not selected: ../core/src/x.ts\n' +
        'affected: every module changed since HEAD was deleted; no test run\n',
    )
  })

  it('widens for what the setup imports when vitest does not trace it', async () => {
    const files = {
      '/repo/node_modules/vitest/package.json': '{"version":"4.1.12"}',
      '/repo/vitest.config.ts':
        "export default { test: { setupFiles: ['./test/setup.ts'] } }",
      '/repo/test/setup.ts': "import './matchers'",
      '/repo/test/matchers.ts': 'export {}',
    }
    const io = commandIoFor(files, [], [], {
      changed: changed('/repo/test/matchers.ts'),
    })
    expect(await runCli(['affected', '--plan'], io)).toBe(0)
    expect(io.out.join('')).toContain(
      'whole suite, because test/matchers.ts can reach every test',
    )
  })
})
