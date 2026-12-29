import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { gotoSettled } from '@/capture/gotoSettled.js'

import { fixtureFindings } from './fixtureFindings.js'

const APP = `<!doctype html><html lang="en"><title>Shop</title>
<main><h1>Shop</h1><button type="button">Edit</button></main>
<script>
  document.querySelector('button').onclick = () => {
    const dialog = document.createElement('dialog')
    document.body.append(dialog)
    dialog.showModal()
  }
</script></html>`

describe('codeality-ui between two hash routes', () => {
  let documents = 0
  const server = createServer((request, response) => {
    if (request.url === '/') documents += 1
    response.writeHead(request.url === '/' ? 200 : 404, {
      'content-type': 'text/html',
    })
    response.end(request.url === '/' ? APP : '')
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

  it('loads the document again, leaving the first dialog behind', async () => {
    const findings = await fixtureFindings({
      baseUrl,
      routes: [{ path: '/#/orders', click: ['text=Edit'] }, '/#/clients'],
    })
    const dialogs = findings.filter(({ rule }) => rule === 'empty-dialog')
    expect(dialogs.map(({ route }) => route)).toEqual(['/#/orders'])
  }, 120_000)

  it('requests the document once for each hash route it opens', async () => {
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      documents = 0
      await gotoSettled(page, `${baseUrl}/#/orders`)
      await gotoSettled(page, `${baseUrl}/#/clients`)
      expect(documents).toBe(2)
    } finally {
      await browser.close()
    }
  }, 120_000)
})
