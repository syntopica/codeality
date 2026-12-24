import { afterEach, describe, expect, it, vi } from 'vitest'

import { kyselyCompileMain } from '@/adapters/kysely/kyselyCompileMain.js'
import { locatedMigrations } from '@/adapters/kysely/locatedMigrations.js'
import { runKyselyCompile } from '@/adapters/kysely/runKyselyCompile.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'
import { kyselyTempProject } from '@tests/adapters/kysely/kyselyTempProject.js'

const FIXTURE = new URL('../../fixtures/kysely', import.meta.url).pathname
const request = {
  root: FIXTURE,
  folder: 'folder',
  export: 'migrations',
  dialects: ['sqlite' as const],
}
const answering =
  (status: number, stdout: string, stderr = ''): CommandRunner =>
  () => ({ status, stdout, stderr, missing: false })

describe('the compiler process', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })
  it('prints the compiled migrations as JSON and exits 0', async () => {
    const out: string[] = []
    vi.spyOn(process.stdout, 'write').mockImplementation((text) => {
      out.push(String(text))
      return true
    })
    expect(await kyselyCompileMain([JSON.stringify(request)])).toBe(0)
    expect(
      (JSON.parse(out.join('')) as { name: string }[]).map((m) => m.name),
    ).toEqual(['2026_01_01_first', '2026_01_02_second'])
  })
  it('keeps what the migrations print out of the JSON', async () => {
    const root = kyselyTempProject({
      'migrations/a.ts':
        "console.log('loading')\nexport const up = async () => { console.info('up'); process.stdout.write('raw') }\n",
    })
    const out: string[] = []
    const err: string[] = []
    vi.spyOn(process.stdout, 'write').mockImplementation((text) => {
      out.push(String(text))
      return true
    })
    vi.spyOn(process.stderr, 'write').mockImplementation((text) => {
      err.push(String(text))
      return true
    })
    const argument = JSON.stringify({ ...request, root, folder: 'migrations' })
    expect(await kyselyCompileMain([argument])).toBe(0)
    expect(JSON.parse(out.join(''))).toHaveLength(1)
    expect(err.join('')).toContain('raw')
  })
  it('exits 2 on a configuration error and 3 on anything else', async () => {
    const err: string[] = []
    vi.spyOn(process.stderr, 'write').mockImplementation((text) => {
      err.push(String(text))
      return true
    })
    expect(
      await kyselyCompileMain([
        JSON.stringify({ ...request, folder: 'missing' }),
      ]),
    ).toBe(2)
    expect(await kyselyCompileMain(['not json'])).toBe(3)
    expect(err[0]).toMatch(/^configuration error: kysely.migrations: "missing"/)
  })
  it('is run with node and the shipped asset, and its JSON is parsed', () => {
    let seen: { command: string; args: string[] } | undefined
    const runner: CommandRunner = (command, args) => {
      seen = { command, args }
      return { status: 0, stdout: '[]', stderr: '', missing: false }
    }
    expect(runKyselyCompile(runner, request)).toEqual([])
    expect(seen?.command).toBe(process.execPath)
    expect(seen?.args[0]).toMatch(/assets\/kysely-compile\.mjs$/)
    expect(JSON.parse(seen?.args[1] ?? '')).toEqual(request)
  })
  it('passes the notices of a successful compilation on to stderr, each once', () => {
    const err: string[] = []
    vi.spyOn(process.stderr, 'write').mockImplementation((text) => {
      err.push(String(text))
      return true
    })
    const notice = 'kysely.migrations: m/helpers.ts exports no up()\n'
    runKyselyCompile(answering(0, '[]', `${notice}loading\n${notice}`), request)
    expect(err).toEqual([notice])
  })
  it('forwards the configured query responses to the compiler process', () => {
    let sent: unknown
    const runner: CommandRunner = (_command, args) => {
      sent = JSON.parse(args[1] ?? '')
      return { status: 0, stdout: '[]', stderr: '', missing: false }
    }
    const queryResponses = [
      { match: '@@session.sql_mode', rows: [{ mode: '' }] },
    ]
    locatedMigrations(
      runner,
      FIXTURE,
      {
        folder: 'folder',
        export: 'migrations',
        moneyColumns: false,
        queryResponses,
      },
      ['mysql'],
    )
    expect(sent).toMatchObject({ dialects: ['mysql'], queryResponses })
  })
  it('maps exit 2 to a ConfigError and any other failure to an Error', () => {
    expect(() =>
      runKyselyCompile(
        answering(
          2,
          '',
          'configuration error: kysely.migrations: "x" does not exist\n',
        ),
        request,
      ),
    ).toThrow(new ConfigError('kysely.migrations: "x" does not exist'))
    expect(() =>
      runKyselyCompile(
        answering(3, '', 'error: kysely is not installed'),
        request,
      ),
    ).toThrow(/compiler exited 3: error: kysely is not installed/)
    expect(() => runKyselyCompile(answering(0, 'oops'), request)).toThrow(
      /printed no JSON/,
    )
  })
})
