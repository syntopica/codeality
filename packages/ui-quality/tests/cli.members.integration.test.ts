import { mkdtempSync, writeFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { runCli } from '@/cli/runCli.js'
import { membersSite } from '@tests/membersSite.js'

const CAPTURE_FAILED = 'capture-failed'
const AUTH = {
  loginPath: '/login',
  usernameEnv: 'UIQ_MEMBER',
  passwordEnv: 'UIQ_MEMBER_PASSWORD',
}
const site = membersSite()

const projectWith = (settings: object): string => {
  const root = mkdtempSync(join(tmpdir(), 'uiq-members-'))
  const { port } = site.server.address() as AddressInfo
  writeFileSync(
    join(root, 'codeality-ui.json'),
    JSON.stringify({
      baseUrl: `http://127.0.0.1:${String(port)}`,
      viewports: [{ width: 1440, height: 900 }],
      colorSchemes: ['light'],
      ...settings,
    }),
  )
  return root
}

const check = async (root: string): Promise<{ code: number; text: string }> => {
  const text: string[] = []
  const write = (part: string): void => void text.push(part)
  const code = await runCli(['check', '--json'], {
    root,
    stdout: write,
    stderr: write,
  })
  return { code, text: text.join('') }
}

describe('routes behind a sign-in', () => {
  beforeAll(async () => {
    await new Promise<void>((resolve) =>
      site.server.listen(0, '127.0.0.1', resolve),
    )
  })
  afterAll(() => {
    site.server.close()
  })
  beforeEach(() => {
    site.posts.length = 0
    site.shown.length = 0
    site.missedRead = 0
    vi.stubEnv('UIQ_MEMBER', 'reader@example.com')
    vi.stubEnv('UIQ_MEMBER_PASSWORD', 'synthetic-fixture')
  })
  afterEach(() => vi.unstubAllEnvs())

  it('signs in once a run, renews an expired session and submits no form of the app', async () => {
    const root = projectWith({
      routes: ['/users/new', '/private', '/login'],
      colorSchemes: ['light', 'dark'],
      auth: AUTH,
    })
    const first = await check(root)
    expect(first.text).not.toContain(CAPTURE_FAILED)
    expect(site.posts).toEqual(['/login'])
    site.session = 'second'
    const renewed = await check(root)
    expect(renewed.text).not.toContain(CAPTURE_FAILED)
    expect(site.posts).toEqual(['/login', '/login'])
  }, 180_000)

  it('opens a route again when it bounces right after the sign-in', async () => {
    // Request 1 is the page the form leads to, 2 the route opened after it: a
    // session another process has not seen yet sends that one to /login.
    site.missedRead = 2
    const run = await check(projectWith({ routes: ['/private'], auth: AUTH }))
    expect(run.text).not.toContain(CAPTURE_FAILED)
    // Later passes load the route again; only the first two reads matter here.
    expect(site.shown.slice(0, 2)).toEqual(['/private', '/private'])
  }, 180_000)

  it('fails a route that lands on another page, naming both, unless it is meant to', async () => {
    const lost = await check(projectWith({ routes: ['/private'] }))
    expect(lost.code).toBe(1)
    expect(lost.text).toContain(CAPTURE_FAILED)
    expect(lost.text).toContain('/private led to /login')
    const meant = await check(
      projectWith({ routes: [{ path: '/private', redirectsTo: '/log*' }] }),
    )
    expect(meant.text).not.toContain(CAPTURE_FAILED)
  }, 180_000)
})
