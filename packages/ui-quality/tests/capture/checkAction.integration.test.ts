import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import type { Browser } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { checkAction } from '@/capture/checkAction.js'

const PAGES: Record<string, string> = {
  '/late': `<main><form id="form"><button>Save</button><p></p></form></main><script>
    form.onsubmit = (event) => {
      event.preventDefault()
      document.querySelector('p').textContent = 'Sending'
      setTimeout(() => fetch('/write', { method: 'POST' }), 900)
    }</script>`,
  '/window':
    '<main><form method="post" target="_blank" action="/write"><button>Save</button></form></main>',
  '/worker': `<main><form method="post" action="/write"><button>Save</button></form></main>
    <script>navigator.serviceWorker.register('/worker.js')</script>`,
}
const WORKER = `self.addEventListener('activate', (event) => event.waitUntil(clients.claim()))
self.addEventListener('fetch', (event) => event.respondWith(fetch(event.request)))`
const CONTROLLED =
  'navigator.serviceWorker.ready.then(() => new Promise((done) => { const poll = () => navigator.serviceWorker.controller ? done(true) : setTimeout(poll, 20); poll() }))'

describe('the submit check', () => {
  let browser: Browser
  const writes: string[] = []
  const server = createServer((request, response) => {
    const path = request.url ?? ''
    if (request.method !== 'GET')
      writes.push(`${String(request.method)} ${path}`)
    const script = path === '/worker.js'
    response.setHeader('content-type', script ? 'text/javascript' : 'text/html')
    response.end(script ? WORKER : (PAGES[path] ?? 'Saved'))
  })
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  }, 60_000)
  afterAll(async () => {
    await browser.close()
    server.close()
  })
  beforeEach(() => {
    writes.length = 0
  })

  it.each(['/late', '/window', '/worker'])(
    'keeps the write of %s off the server and leaves no window open',
    async (path) => {
      const context = await browser.newContext()
      const page = await context.newPage()
      const { port } = server.address() as AddressInfo
      await page.goto(`http://127.0.0.1:${String(port)}${path}`)
      if (path === '/worker') await page.evaluate(CONTROLLED)
      expect(await checkAction(page, 'main')).toEqual({ behaviour: [] })
      expect(page.url()).toBe('about:blank')
      expect(context.pages()).toEqual([page])
      await page.waitForTimeout(1_000)
      expect(writes).toEqual([])
      await context.close()
    },
    30_000,
  )
})
