import type { Browser } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { reachableActionsOf } from '@/capture/reachableActionsOf.js'
import type { ScreenRequest } from '@/capture/ScreenRequest.js'
import type { ServedSite } from '@tests/ServedSite.js'
import { serveHtmlPages } from '@tests/serveHtmlPages.js'

const PAGE = `<main><button aria-haspopup="menu">More</button></main><script>
  document.querySelector('button').onclick = () => {
    window.open('/popup')
    setTimeout(() => fetch('/write', { method: 'POST' }), 1500)
  }</script>`

describe('the actions pass', () => {
  let browser: Browser
  let site: ServedSite
  const writes: string[] = []
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
    site = await serveHtmlPages({ '/more': PAGE }, writes)
  }, 60_000)
  afterAll(async () => {
    await browser.close()
    site.server.close()
  })

  it('keeps a late write of a menu button off the server and closes its window', async () => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await reachableActionsOf({
      page,
      route: { path: '/more', main: 'main', click: [], localStorage: {} },
      screen: {
        route: '/more',
        viewport: { width: 1440, height: 900 },
        colorScheme: 'light',
      },
      collectActions: true,
      baseUrl: site.baseUrl,
      auth: null,
    } as unknown as ScreenRequest)
    await page.waitForTimeout(2_000)
    expect(writes).toEqual([])
    expect(context.pages()).toEqual([page])
    await context.close()
  }, 30_000)
})
