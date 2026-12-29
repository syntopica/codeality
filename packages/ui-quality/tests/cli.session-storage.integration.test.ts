import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

// Keeps its token where Playwright's storage state does not reach, and shows
// its sign-in form in place.
const APP = `<!doctype html><html lang="en"><title>Shop</title><main></main><script>
  const main = document.querySelector('main')
  const render = () => {
    if (sessionStorage.getItem('token'))
      main.innerHTML = '<h1>Orders</h1><img src="/missing.png" alt="Chart" width="80" height="80">'
    else {
      main.innerHTML = '<form><label>Email <input type="email"></label><label>Password <input type="password"></label><button type="submit">Sign in</button></form>'
      main.querySelector('form').onsubmit = (event) => {
        event.preventDefault()
        sessionStorage.setItem('token', '1')
        render()
      }
    }
  }
  render()
</script></html>`

describe('codeality-ui on a session the saved state does not keep', () => {
  it('signs in again for the next viewport', async () => {
    const server = createServer((request, response) => {
      response.writeHead(request.url === '/orders' ? 200 : 404, {
        'content-type': 'text/html',
      })
      response.end(request.url === '/orders' ? APP : '')
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    process.env['UI_QUALITY_USER'] = 'ana@example.com'
    process.env['UI_QUALITY_PASSWORD'] = 'secret'
    try {
      const findings = await fixtureFindings({
        baseUrl: `http://127.0.0.1:${String(port)}`,
        auth: {},
        routes: ['/orders'],
        viewports: [
          { width: 1280, height: 800 },
          { width: 390, height: 844 },
        ],
        colorSchemes: ['light'],
      })
      const broken = findings.filter(({ rule }) => rule === 'broken-image')
      expect(broken.flatMap(({ screens }) => screens)).toHaveLength(2)
    } finally {
      delete process.env['UI_QUALITY_USER']
      delete process.env['UI_QUALITY_PASSWORD']
      server.close()
    }
  }, 120_000)
})
