import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { describe, expect, it } from 'vitest'

import { fixtureFindings } from './fixtureFindings.js'

const page = (script: string): string =>
  `<!doctype html><html lang="en"><title>Orders</title><style>.bar{width:1700px}.bar[hidden]{display:none}</style><main><h1>Orders</h1><div class="bar" hidden><button>Print</button></div><table><tbody><tr><td><input type="checkbox" aria-label="a"></td><td>Alder</td></tr><tr><td><input type="checkbox" aria-label="b"></td><td>Birch</td></tr><tr><td><input type="checkbox" aria-label="c"></td><td>Cedar</td></tr></tbody></table></main><script>const main = document.querySelector('main'); ${script}</script></html>`

const PAGES: Record<string, string> = {
  // An autosave slower than the wait after the click.
  // The long list makes measuring outlast the debounce.
  '/autosave': page(
    `main.insertAdjacentHTML('beforeend', '<p><a href="#x">Row of text</a></p>'.repeat(1500)); let timer; main.addEventListener('change', () => { clearTimeout(timer); timer = setTimeout(() => fetch('/save', { method: 'POST' }), 1500) })`,
  ),
}

describe('codeality-ui ticking rows', () => {
  it('keeps a write debounced past the toggle off the server', async () => {
    const writes: string[] = []
    const server = createServer((request, response) => {
      if (request.method !== 'GET') writes.push(request.url ?? '')
      response.setHeader('content-type', 'text/html')
      response.end(PAGES[(request.url ?? '').split('?')[0] ?? ''] ?? '')
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    try {
      await fixtureFindings({
        baseUrl: `http://127.0.0.1:${String(port)}`,
        routes: Object.keys(PAGES),
      })
      expect(writes).toEqual([])
    } finally {
      server.closeAllConnections()
      server.close()
    }
  }, 120_000)
})
