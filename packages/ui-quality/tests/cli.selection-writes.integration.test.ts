import { createHash } from 'node:crypto'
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
  // A selection kept in the query, and a socket that hears of every change.
  '/socket': page(
    `const socket = new WebSocket('ws://' + location.host); socket.onopen = () => socket.send('hello'); main.addEventListener('change', () => { history.replaceState(null, '', '?ticked=1'); document.querySelector('.bar').hidden = false; socket.send('tick') }); document.querySelector('.bar button').onclick = () => socket.send('print')`,
  ),
  // The same socket, held by a dedicated worker.
  '/worker': page(
    `const source = "let socket; onmessage = ({ data }) => { if (socket) socket.send(data); else { socket = new WebSocket(data); socket.onopen = () => socket.send('worker hello') } }"; const worker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))); worker.postMessage('ws://' + location.host); main.addEventListener('change', () => { document.querySelector('.bar').hidden = false; worker.postMessage('worker tick') }); document.querySelector('.bar button').onclick = () => worker.postMessage('worker print')`,
  ),
}

describe('codeality-ui ticking rows', () => {
  it('keeps a debounced write and a socket frame off the server', async () => {
    const writes: string[] = []
    const frames: string[] = []
    const server = createServer((request, response) => {
      if (request.method !== 'GET') writes.push(request.url ?? '')
      response.setHeader('content-type', 'text/html')
      response.end(PAGES[(request.url ?? '').split('?')[0] ?? ''] ?? '')
    })
    server.on('upgrade', (request, socket) => {
      const accept = createHash('sha1')
        .update(
          `${String(request.headers['sec-websocket-key'])}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`,
        )
        .digest('base64')
      socket.write(
        `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
      )
      socket.on('error', () => undefined)
      // Short masked frames only: two header bytes, four of mask, the text.
      socket.on('data', (data: Buffer) => {
        for (let at = 0; at + 6 <= data.length;) {
          const length = (data[at + 1] ?? 0) & 127
          const mask = data.subarray(at + 2, at + 6)
          const text = data.subarray(at + 6, at + 6 + length)
          if (((data[at] ?? 0) & 15) === 1)
            frames.push(
              String(Buffer.from(text.map((b, i) => b ^ (mask[i % 4] ?? 0)))),
            )
          at += 6 + length
        }
      })
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    try {
      const findings = await fixtureFindings({
        baseUrl: `http://127.0.0.1:${String(port)}`,
        routes: Object.keys(PAGES),
        enable: ['selection-partial'],
      })
      expect(writes).toEqual([])
      expect([...new Set(frames)].sort()).toEqual(['hello', 'worker hello'])
      const overflow = findings.find(
        ({ rule, route }) =>
          rule === 'horizontal-overflow' && route === '/socket',
      )
      expect(overflow?.screens).toEqual([
        '1440x900 light ticked 1 row',
        '1440x900 light ticked 3 rows',
      ])
    } finally {
      server.closeAllConnections()
      server.close()
    }
  }, 120_000)
})
