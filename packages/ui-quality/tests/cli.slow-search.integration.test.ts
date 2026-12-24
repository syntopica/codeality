import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const NAMES = ['Mieres', 'Zamora', 'Burgos', 'Toledo']
const DELAY_MS = 1_500
const PAGE = `<!doctype html><html lang="en"><title>Places</title><main>
<h1>Places</h1><label>Search <input type="search"></label>
<table><tbody>${NAMES.map((name) => `<tr><td>${name}</td></tr>`).join('')}</tbody></table></main>
<script>
  fetch('/totals')
  document.querySelector('input').addEventListener('input', async (event) => {
    const names = await (await fetch('/search?q=' + event.target.value)).json()
    document.querySelector('tbody').innerHTML =
      names.map((name) => '<tr><td>' + name + '</td></tr>').join('')
  })
</script></html>`

describe('codeality-ui on a page with a slow search', () => {
  it('reports the slow request of the load and not the ones its own search made', async () => {
    let searches = 0
    const server = createServer((request, response) => {
      const url = new URL(request.url ?? '/', 'http://fixture.test')
      if (url.pathname === '/places') {
        response.setHeader('content-type', 'text/html')
        response.end(PAGE)
        return
      }
      if (url.pathname === '/search') searches += 1
      const query = (url.searchParams.get('q') ?? '').toLowerCase()
      setTimeout(() => {
        response.setHeader('content-type', 'application/json')
        response.end(
          JSON.stringify(
            NAMES.filter((name) => name.toLowerCase().includes(query)),
          ),
        )
      }, DELAY_MS)
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    try {
      const findings = await fixtureFindings({
        baseUrl: `http://127.0.0.1:${String(port)}`,
        routes: ['/places'],
      })
      expect(searches).toBeGreaterThan(0)
      expect(
        findings
          .filter((finding) => finding.rule === 'slow-request')
          .map((finding) => finding.subject),
      ).toEqual(['GET /totals'])
    } finally {
      server.closeAllConnections()
      server.close()
    }
  }, 120_000)
})
