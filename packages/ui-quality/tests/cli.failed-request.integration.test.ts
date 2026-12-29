import { mkdtempSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'

import { captureCli } from './captureCli.js'
import { CLI_CONFIG } from './CLI_CONFIG.js'

describe('codeality-ui console-error on failed requests', () => {
  it('reports a second address that answers 404 against a baseline of the first', async () => {
    let scripts = '<script src="/metrics.js?v=1"></script>'
    const server = createServer((request, response) => {
      const home = request.url === '/'
      response.writeHead(home ? 200 : 404, { 'content-type': 'text/html' })
      response.end(
        home
          ? `<!doctype html><html lang="en"><title>Orders</title><link rel="icon" href="data:,"><main><h1>Orders</h1></main>${scripts}</html>`
          : '',
      )
    })
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', resolve)
    })
    const { port } = server.address() as AddressInfo
    const root = mkdtempSync(join(tmpdir(), 'uiq-'))
    writeFileSync(
      join(root, CLI_CONFIG),
      JSON.stringify({
        baseUrl: `http://127.0.0.1:${String(port)}`,
        routes: ['/'],
        viewports: [{ width: 1440, height: 900 }],
        colorSchemes: ['light'],
      }),
    )
    try {
      await runCli(['baseline', 'create'], captureCli(root).io)
      scripts += '<script src="/app-chunk.js"></script>'
      const check = captureCli(root)
      expect(await runCli(['check'], check.io)).toBe(1)
      expect(check.out.join('')).toContain('1 new, 1 known')
      expect(check.out.join('')).toContain('/app-chunk.js')
    } finally {
      server.close()
    }
  }, 240_000)
})
