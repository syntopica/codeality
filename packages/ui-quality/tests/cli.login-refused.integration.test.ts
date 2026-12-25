import { once } from 'node:events'
import { mkdtempSync, writeFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'

import { captureCli } from './captureCli.js'
import { CLI_CONFIG } from './CLI_CONFIG.js'
import { loginSite } from './loginSite.js'

const VIEWPORT_HEIGHT = 900

// The waits are real, so the cases run at once instead of adding up.
describe.concurrent('codeality-ui with credentials the site refuses', () => {
  beforeAll(() => {
    process.env['UIQ_TEST_USER'] = 'reader@example.com'
    process.env['UIQ_TEST_PASSWORD'] = 'not-a-secret'
  })
  afterAll(() => {
    delete process.env['UIQ_TEST_USER']
    delete process.env['UIQ_TEST_PASSWORD']
  })
  it.each(['document', 'stays', 'comes-back'] as const)(
    'sends them once and ends as configuration when the form is "%s"',
    async (form) => {
      const { server, attempts } = loginSite(form)
      server.listen(0, '127.0.0.1')
      await once(server, 'listening')
      const { port } = server.address() as AddressInfo
      const root = mkdtempSync(join(tmpdir(), 'uiq-'))
      writeFileSync(
        join(root, CLI_CONFIG),
        JSON.stringify({
          baseUrl: `http://127.0.0.1:${String(port)}`,
          routes: ['/one', '/two'],
          viewports: [
            { width: 1440, height: VIEWPORT_HEIGHT },
            { width: 1024, height: VIEWPORT_HEIGHT },
          ],
          colorSchemes: ['light'],
          auth: {
            loginPath: '/login',
            usernameEnv: 'UIQ_TEST_USER',
            passwordEnv: 'UIQ_TEST_PASSWORD',
          },
        }),
      )
      const run = captureCli(root)
      try {
        expect(await runCli(['check'], run.io)).toBe(2)
      } finally {
        server.closeAllConnections()
        server.close()
      }
      expect(attempts()).toBe(1)
      expect(run.err.join('')).toContain('UIQ_TEST_PASSWORD')
      expect(run.err.join('')).not.toContain('not-a-secret')
    },
    120_000,
  )
})
