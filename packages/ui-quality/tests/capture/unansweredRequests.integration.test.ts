import { describe, expect, it } from 'vitest'

import { recordRequests } from '@/capture/recordRequests.js'
import { withPage } from '@tests/withPage.js'

describe('recordRequests on a request still open', () => {
  it('keeps the unanswered ones of the site, not streams, long polls or other sites', async () => {
    const requests = await withPage(async (page) => {
      await page.route('**/*', async (route) => {
        const { pathname } = new URL(route.request().url())
        if (pathname === '/')
          await route.fulfill({ contentType: 'text/html', body: 'ok' })
        else if (pathname === '/poll' && route.request().url().endsWith('?1'))
          await route.fulfill({ body: 'news' })
      })
      const log = recordRequests(page)
      await page.goto('http://app.fixture.test/')
      await page.evaluate(`
        fetch('/aborted', { signal: AbortSignal.timeout(50) }).catch(() => {})
        fetch('/poll?1').then(() => fetch('/poll?2'))
        fetch('http://api.fixture.test/report', { mode: 'no-cors' })
        fetch('http://widget.example/hold', { mode: 'no-cors' })
        undefined
      `)
      await page.waitForTimeout(500)
      log.ignoreNew()
      await page.evaluate(`fetch('/after-measuring'); undefined`)
      await page.waitForTimeout(100)
      log.stop()
      return log.requests.filter((request) => request.unanswered)
    })
    expect(requests.map((request) => request.url)).toEqual([
      'http://api.fixture.test/report',
    ])
    expect(requests[0]?.durationMs).toBeGreaterThanOrEqual(400)
  })
})
