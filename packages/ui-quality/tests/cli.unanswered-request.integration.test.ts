import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const page = (script: string): string =>
  `<!doctype html><html lang="en"><title>Report</title><main><h1>Report</h1><p>Loading the report</p></main><script>${script}</script></html>`

const PAGES: Record<string, string> = {
  '/slow9': page(`fetch('/api/9')`),
  '/slow3': page(`fetch('/api/3')`),
  // The first request of a long poll has no earlier answer to go by.
  '/poll': page(`fetch('/api/poll')`),
  '/stream': page(`new EventSource('/events'); fetch('/events')`),
}
const DELAYS: Record<string, number> = {
  '/api/9': 9_000,
  '/api/3': 3_000,
}

describe('codeality-ui on a request still open when the screen is measured', () => {
  it('reports it, and leaves an open event stream alone', async () => {
    const server = createServer((request, response) => {
      const { pathname } = new URL(request.url ?? '/', 'http://fixture.test')
      const body = PAGES[pathname]
      if (body) {
        response.setHeader('content-type', 'text/html')
        response.end(body)
      } else if (pathname === '/events') {
        response.writeHead(200, { 'content-type': 'text/event-stream' })
        response.write('data: 1\n\n')
      } else if (pathname !== '/api/poll')
        setTimeout(() => response.end('ok'), DELAYS[pathname] ?? 0)
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    try {
      const findings = await fixtureFindings({
        baseUrl: `http://127.0.0.1:${String(port)}`,
        routes: Object.keys(PAGES),
        viewports: [{ width: 1280, height: 800 }],
        colorSchemes: ['light'],
      })
      const slow = findings.filter((finding) => finding.rule === 'slow-request')
      expect(
        slow.map(({ route, subject }) => `${route} ${subject}`).sort(),
      ).toEqual([
        '/poll GET /api/poll',
        '/slow3 GET /api/3',
        '/slow9 GET /api/9',
      ])
      expect(slow.find(({ route }) => route === '/slow3')?.message).toContain(
        'while the page loaded and',
      )
      expect(slow.find(({ route }) => route === '/slow9')?.message).toContain(
        'had no response',
      )
    } finally {
      server.closeAllConnections()
      server.close()
    }
  }, 120_000)
})
