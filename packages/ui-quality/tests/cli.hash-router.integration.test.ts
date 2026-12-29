import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const APP = `<!doctype html><html lang="en"><title>Shop</title><main></main><script>
  const main = document.querySelector('main')
  const render = () => {
    if (location.hash.startsWith('#/orders') && !localStorage.getItem('token'))
      location.hash = '#/login?next=orders'
    if (location.hash.startsWith('#/login')) {
      main.innerHTML = '<form><label>Email <input type="email"></label><label>Password <input type="password"></label><button type="submit">Sign in</button></form>'
      main.querySelector('form').onsubmit = (event) => {
        event.preventDefault()
        localStorage.setItem('token', '1')
        location.hash = '#/orders'
      }
    } else if (location.hash === '#/orders')
      main.innerHTML = '<h1>Orders</h1><img src="/missing.png" alt="Chart" width="80" height="80">'
    else main.innerHTML = '<h1 id="help">Help</h1>'
  }
  addEventListener('hashchange', render)
  render()
</script></html>`

describe('codeality-ui on a hash-routed app', () => {
  const server = createServer((request, response) => {
    response.writeHead(request.url === '/' ? 200 : 404, {
      'content-type': 'text/html',
    })
    response.end(request.url === '/' ? APP : '')
  })
  let config = {}
  beforeAll(async () => {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    config = {
      baseUrl: `http://127.0.0.1:${String(port)}`,
      viewports: [{ width: 1280, height: 800 }],
      colorSchemes: ['light'],
    }
    process.env['UI_QUALITY_USER'] = 'ana@example.com'
    process.env['UI_QUALITY_PASSWORD'] = 'secret'
  })
  afterAll(() => {
    delete process.env['UI_QUALITY_USER']
    delete process.env['UI_QUALITY_PASSWORD']
    server.close()
  })

  const rulesOf = async (overrides: object) => {
    const findings = await fixtureFindings({ ...config, ...overrides })
    return findings.filter(({ rule }) =>
      ['broken-image', 'capture-failed'].includes(rule),
    )
  }

  it('signs in through the hash login and measures the route', async () => {
    const findings = await rulesOf({
      auth: { loginPath: '/#/login' },
      routes: ['/#/orders'],
    })
    expect(findings.map(({ rule }) => rule)).toEqual(['broken-image'])
  }, 120_000)

  it('refuses the sign-in page under the route without auth', async () => {
    const findings = await rulesOf({ routes: ['/#/orders'] })
    expect(findings.map(({ rule }) => rule)).toEqual(['capture-failed'])
    expect(findings[0]?.message).toContain('/#/orders led to /#/login;')
  }, 120_000)

  it('accepts a plain anchor', async () => {
    expect(await rulesOf({ routes: ['/#help'] })).toEqual([])
  }, 120_000)
})
