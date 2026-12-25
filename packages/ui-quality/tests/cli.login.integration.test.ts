import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'

import type { ServedSite } from './ServedSite.js'
import { serveFixtureSite } from './serveFixtureSite.js'

describe('codeality-ui login', () => {
  let site: ServedSite
  beforeAll(async () => {
    site = await serveFixtureSite()
  })
  afterAll(() => {
    site.server.closeAllConnections()
    site.server.close()
  })
  afterEach(() => {
    delete process.env['UIQ_TEST_USER']
    delete process.env['UIQ_TEST_PASSWORD']
  })
  it('fills the email field rather than a hidden text field before it', async () => {
    process.env['UIQ_TEST_USER'] = 'reader@example.com'
    process.env['UIQ_TEST_PASSWORD'] = 'not-a-secret'
    const root = mkdtempSync(join(tmpdir(), 'uiq-'))
    writeFileSync(
      join(root, 'codeality-ui.json'),
      JSON.stringify({
        baseUrl: site.baseUrl,
        routes: ['/gate.html'],
        viewports: [{ width: 1440, height: 900 }],
        colorSchemes: ['light'],
        auth: {
          loginPath: '/login.html',
          usernameEnv: 'UIQ_TEST_USER',
          passwordEnv: 'UIQ_TEST_PASSWORD',
        },
      }),
    )
    const err: string[] = []
    const code = await runCli(['check'], {
      root,
      stdout: () => undefined,
      stderr: (text: string) => err.push(text),
    })
    expect(err.join('')).not.toContain('error:')
    expect(code).toBe(0)
  }, 120_000)

  it('signs in on a form rendered in place at the route itself', async () => {
    process.env['UIQ_TEST_USER'] = 'reader@example.com'
    process.env['UIQ_TEST_PASSWORD'] = 'not-a-secret'
    const root = mkdtempSync(join(tmpdir(), 'uiq-'))
    writeFileSync(
      join(root, 'codeality-ui.json'),
      JSON.stringify({
        baseUrl: site.baseUrl,
        routes: [{ path: '/inplace.html', waitFor: '#signed-in' }],
        viewports: [{ width: 1440, height: 900 }],
        colorSchemes: ['light'],
        auth: {
          usernameEnv: 'UIQ_TEST_USER',
          passwordEnv: 'UIQ_TEST_PASSWORD',
        },
      }),
    )
    const err: string[] = []
    const out: string[] = []
    const code = await runCli(['check'], {
      root,
      stdout: (text: string) => out.push(text),
      stderr: (text: string) => err.push(text),
    })
    expect(err.join('')).not.toContain('error:')
    expect(out.join('')).toBe('0 findings\n')
    expect(code).toBe(0)
  }, 120_000)

  it('measures a signed-in page that changes the password instead of signing in on it', async () => {
    process.env['UIQ_TEST_USER'] = 'reader@example.com'
    process.env['UIQ_TEST_PASSWORD'] = 'not-a-secret'
    const root = mkdtempSync(join(tmpdir(), 'uiq-'))
    writeFileSync(
      join(root, 'codeality-ui.json'),
      JSON.stringify({
        baseUrl: site.baseUrl,
        routes: ['/account.html'],
        viewports: [{ width: 1440, height: 900 }],
        colorSchemes: ['light'],
        auth: {
          loginPath: '/login.html',
          usernameEnv: 'UIQ_TEST_USER',
          passwordEnv: 'UIQ_TEST_PASSWORD',
        },
      }),
    )
    const out: string[] = []
    const code = await runCli(['check', '--json'], {
      root,
      stdout: (text: string) => out.push(text),
      stderr: () => undefined,
    })
    expect(out.join('')).not.toContain('capture-failed')
    expect(code).toBe(0)
  }, 120_000)
})
