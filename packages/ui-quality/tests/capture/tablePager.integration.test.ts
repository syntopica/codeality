import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

import type { Browser, Page } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { checkPagination } from '@/capture/checkPagination.js'

const TABLE = `<table><tbody>${['a', 'b', 'c', 'd', 'e'].map((row) => `<tr><td>${row}</td></tr>`).join('')}</tbody></table>`
const PAGES: Record<string, string> = {
  '/checkout': `<main>${TABLE}<button type="button">Next</button></main>`,
  '/docs/options': `<main>${TABLE}<a href="/docs/setup">Previous</a> <a href="/docs/usage">Next</a></main>`,
  '/disabled-previous': `<main>${TABLE}<button disabled>Previous</button><button>Next</button></main>`,
  '/landmark': `<main>${TABLE}<nav aria-label="Pagination"><button>Next</button></nav></main>`,
  '/linked': `<main>${TABLE}<a href="?page=2">Next</a></main>`,
}

describe('the pager of a table', () => {
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end(PAGES[(request.url ?? '').split('?')[0] ?? ''] ?? '')
  })
  let browser: Browser
  let page: Page
  let baseUrl = ''
  beforeAll(async () => {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const { port } = server.address() as AddressInfo
    baseUrl = `http://127.0.0.1:${String(port)}`
    browser = await chromium.launch()
    page = await browser.newPage()
  }, 60_000)
  afterAll(async () => {
    await browser.close()
    server.closeAllConnections()
    server.close()
  })

  const failuresAt = async (path: string) => {
    await page.goto(baseUrl + path)
    return checkPagination(page, 'main', page.locator('table'))
  }

  it.each(['/checkout', '/docs/options'])(
    'leaves the Next of %s alone',
    async (path) => {
      expect(await failuresAt(path)).toEqual([])
    },
    60_000,
  )

  it.each(['/disabled-previous', '/landmark', '/linked'])(
    'reports the pager of %s that changes nothing',
    async (path) => {
      expect(await failuresAt(path)).toHaveLength(1)
    },
    60_000,
  )
})
