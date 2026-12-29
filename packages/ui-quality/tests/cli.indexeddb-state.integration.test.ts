import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

// The sign-in keeps a token and a key that cannot be written to a state file.
const SIGN_IN = `<!doctype html><html lang="en"><title>Sign in</title><main><h1>Sign in</h1><form><label>Email <input type="email"></label><label>Password <input type="password"></label><button>Sign in</button></form></main><script>
document.querySelector('form').addEventListener('submit', async (event) => {
  event.preventDefault()
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt'])
  const open = indexedDB.open('vault', 1)
  open.onupgradeneeded = () => open.result.createObjectStore('keys')
  open.onsuccess = () => {
    const write = open.result.transaction('keys', 'readwrite')
    write.objectStore('keys').put(key, 'main')
    write.oncomplete = () => { localStorage.setItem('token', 'x'); location.replace('/') }
  }
})</script></html>`

// Broken only when the stored key comes back as something else.
const HOME = `<!doctype html><html lang="en"><title>Home</title><main><h1>Home</h1></main><script>
if (!localStorage.getItem('token')) location.replace('/login')
const open = indexedDB.open('vault', 1)
open.onupgradeneeded = () => open.result.createObjectStore('keys')
open.onsuccess = () => {
  const read = open.result.transaction('keys').objectStore('keys').get('main')
  read.onsuccess = () => {
    if (read.result && !(read.result instanceof CryptoKey))
      document.querySelector('main').insertAdjacentHTML('beforeend', '<img alt="Chart" src="missing.png">')
  }
}</script></html>`

describe('codeality-ui saved session with IndexedDB', () => {
  it('does not restore a stored key as a plain object', async () => {
    process.env['UIQ_TEST_USER'] = 'reader@example.com'
    process.env['UIQ_TEST_PASSWORD'] = 'not-a-secret'
    const server = createServer((request, response) => {
      response.statusCode = request.url === '/missing.png' ? 404 : 200
      response.setHeader('content-type', 'text/html')
      response.end(request.url === '/login' ? SIGN_IN : HOME)
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    try {
      const findings = await fixtureFindings({
        baseUrl: `http://localhost:${String(port)}`,
        routes: ['/'],
        colorSchemes: ['light', 'dark'],
        auth: {
          loginPath: '/login',
          usernameEnv: 'UIQ_TEST_USER',
          passwordEnv: 'UIQ_TEST_PASSWORD',
        },
      })
      expect(findings.map(({ rule }) => rule)).not.toContain('broken-image')
    } finally {
      delete process.env['UIQ_TEST_USER']
      delete process.env['UIQ_TEST_PASSWORD']
      server.closeAllConnections()
      server.close()
    }
  }, 120_000)
})
