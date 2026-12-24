import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'

const site = fileURLToPath(new URL('fixtures/site', import.meta.url))

const check = async (session: string, argv: string[]) => {
  const root = mkdtempSync(join(tmpdir(), 'uiq-'))
  const path = join(root, 'session.json')
  writeFileSync(path, session)
  writeFileSync(
    join(root, 'codeality-ui.json'),
    JSON.stringify({
      baseUrl: `file://${site}`,
      routes: ['/fixed.html'],
      viewports: [{ width: 1440, height: 900 }],
      colorSchemes: ['light'],
      auth: { loginPath: '/login.html', storageState: 'session.json' },
    }),
  )
  const err: string[] = []
  const code = await runCli(['check', ...argv], {
    root,
    stdout: () => undefined,
    stderr: (text: string) => err.push(text),
  })
  return { code, err: err.join(''), path }
}

describe('codeality-ui with a broken auth.storageState file', () => {
  it.each([
    ['cut short', '{"cookies":[{"value":"synthetic-token"', []],
    ['not JSON', 'synthetic-token', []],
    ['of another shape', '{"cookies":"synthetic-token"}', []],
    ['not an object', '[]', []],
    ['not JSON, on selected routes', 'synthetic-token', ['--routes', '/*']],
  ])(
    'is a configuration error that names a file %s',
    async (_name, session, argv) => {
      const { code, err, path } = await check(session, argv)
      expect(code).toBe(2)
      expect(err).toContain(`session file ${path} is not`)
      expect(err).not.toContain('synthetic')
    },
    120_000,
  )
})
