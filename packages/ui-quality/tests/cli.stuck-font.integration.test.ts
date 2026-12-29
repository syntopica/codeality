import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const STUCK = `<!doctype html><html lang="en"><title>Shop</title>
  <style>@font-face { font-family: Stuck; src: url('/stuck.woff2'); font-display: swap }
  h1 { font-family: Stuck, sans-serif }</style>
  <main><h1>Orders</h1></main></html>`

describe('codeality-ui with a font that never arrives', () => {
  // The font request is left unanswered on purpose.
  const server = createServer((request, response) => {
    if (request.url === '/stuck.woff2') return
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end(
      request.url === '/next'
        ? '<!doctype html><html lang="en"><title>Next</title><main><h1>Next</h1><img src="data:," alt="Chart" width="80" height="80"></main></html>'
        : STUCK,
    )
  })
  let baseUrl = ''
  beforeAll(async () => {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    baseUrl = `http://127.0.0.1:${String(port)}`
  })
  afterAll(() => {
    server.closeAllConnections()
    server.close()
  })

  it('names the font and still measures the next route', async () => {
    const findings = await fixtureFindings({
      baseUrl,
      routes: ['/', '/next'],
    })
    const failed = findings.filter(({ rule }) => rule === 'capture-failed')
    expect(failed.map(({ route }) => route)).toEqual(['/'])
    expect(failed[0]?.message).toContain('web font Stuck was still loading')
    expect(findings.map(({ rule }) => rule)).toContain('broken-image')
  }, 120_000)
})
