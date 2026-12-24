import { describe, expect, it } from 'vitest'

import { recordRequests } from '@/capture/recordRequests.js'
import { withPage } from '@tests/withPage.js'

describe('recordRequests', () => {
  it('keeps a load request that ends late and leaves out those an interaction makes', async () => {
    const paths = await withPage(async (page) => {
      await page.route('http://fixture.test/**', async (route) => {
        const { pathname } = new URL(route.request().url())
        if (pathname === '/report')
          await new Promise((resolve) => setTimeout(resolve, 1_500))
        await route.fulfill({
          contentType: 'text/html',
          body: pathname === '/' ? `<script>fetch('/report')</script>` : 'ok',
        })
      })
      const log = recordRequests(page)
      const report = page.waitForEvent('requestfinished', (request) =>
        request.url().endsWith('/report'),
      )
      await page.goto('http://fixture.test/', { waitUntil: 'commit' })
      await page.waitForRequest('**/report').catch(() => undefined)
      log.ignoreNew()
      await page.evaluate(`fetch('/search?q=Zebra').then((r) => r.text())`)
      await report
      log.stop()
      return log.requests.map((request) => request.path)
    })
    expect(paths).toEqual(['/', '/report'])
  })
})
