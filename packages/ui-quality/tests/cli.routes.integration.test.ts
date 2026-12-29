import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'

const site = fileURLToPath(new URL('fixtures/site', import.meta.url))

// A login is configured but its credentials are not set, as on a machine that
// only checks the public pages.
const project = (): string => {
  const root = mkdtempSync(join(tmpdir(), 'uiq-'))
  writeFileSync(
    join(root, 'codeality-ui.json'),
    JSON.stringify({
      baseUrl: `file://${site}`,
      routes: ['/fixed.html', '/gate.html'],
      viewports: [{ width: 1440, height: 900 }],
      colorSchemes: ['light'],
      auth: {
        loginPath: '/login.html',
        usernameEnv: 'UIQ_UNSET_USER',
        passwordEnv: 'UIQ_UNSET_PASSWORD',
      },
    }),
  )
  return root
}

const check = async (
  argv: string[],
  root = project(),
): Promise<{ code: number; err: string; out: string }> => {
  const err: string[] = []
  const out: string[] = []
  const code = await runCli(['check', ...argv], {
    root,
    stdout: (text: string) => out.push(text),
    stderr: (text: string) => err.push(text),
  })
  return { code, err: err.join(''), out: out.join('') }
}

describe('codeality-ui check --routes', () => {
  it('stops before the browser when the full run lacks credentials', async () => {
    const { code, err } = await check([])
    expect(code).toBe(2)
    expect(err).toContain('UIQ_UNSET_USER is not set')
  })
  it('measures public routes without credentials', async () => {
    const { code, err } = await check(['--routes', '/fixed*'])
    expect(err).not.toContain('error:')
    expect(code).toBe(0)
  }, 120_000)
  it('still fails on a selected route that bounces to the login', async () => {
    const { code, err } = await check(['--routes', '/gate.html'])
    expect(code).toBe(2)
    expect(err).toContain('UIQ_UNSET_USER is not set')
  }, 120_000)
  it('does not count the findings of routes it did not run as resolved', async () => {
    const root = project()
    writeFileSync(
      join(root, '.codeality-ui-baseline.json'),
      JSON.stringify({
        schemaVersion: 1,
        entries: ['blank-route|/gate.html|main'],
      }),
    )
    const { out } = await check(['--routes', '/fixed*'], root)
    expect(out).toContain('0 new, 0 known\n')
    expect(out).not.toContain('resolved')
  }, 120_000)
  it('refuses a glob that selects nothing', async () => {
    const { code, err } = await check(['--routes', '/admin/**'])
    expect(code).toBe(2)
    expect(err).toContain(
      '--routes /admin/** matches none of the configured routes',
    )
  })
})
