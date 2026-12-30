import type { Page } from 'playwright'
import { expect, it } from 'vitest'

import { failWhenHung } from '@/capture/failWhenHung.js'
import { withPage } from '@tests/withPage.js'

const openFixture = async (page: Page): Promise<void> => {
  await page.route('http://fixture.test/**', async (route) =>
    route.fulfill({ contentType: 'text/html', body: '<p>Ok</p>' }),
  )
  await page.goto('http://fixture.test/')
}

it('fails the work on a page that hangs after it loaded, and frees the page', async () => {
  await withPage(async (page) => {
    await openFixture(page)
    const work = failWhenHung(page, 1500, async () =>
      page.evaluate('for (;;);'),
    )
    await expect(work).rejects.toThrow('stopped responding for 1500 ms')
    await page.goto('http://fixture.test/next')
    expect(await page.evaluate('location.pathname')).toBe('/next')
  })
}, 30_000)

// The first page.route of a page asks its process, which a hung page never
// answers: neither the work nor leaving the page may wait for it.
it('frees a page that hung before anything was routed on it', async () => {
  await withPage(async (page) => {
    await page.goto('data:text/html,<p>Ok</p>')
    const work = failWhenHung(page, 1500, async () => {
      const looping = page.evaluate('for (;;);').catch(() => undefined)
      await page.route('**/api', async (route) => route.abort())
      await looping
    })
    await expect(work).rejects.toThrow('stopped responding')
    expect(page.url()).toBe('about:blank')
    expect(await page.evaluate('1 + 1')).toBe(2)
  })
}, 30_000)

it('fails work that outlived the hang and read another page', async () => {
  await withPage(async (page) => {
    await openFixture(page)
    const work = failWhenHung(page, 1500, async () => {
      await page.evaluate('for (;;);').catch(() => undefined)
      return page.evaluate('document.body.textContent')
    })
    await expect(work).rejects.toThrow('stopped responding')
  })
}, 30_000)

it('passes on the outcome of work with a page that answers', async () => {
  await withPage(async (page) => {
    await openFixture(page)
    expect(await failWhenHung(page, 5000, async () => page.title())).toBe('')
    const failing = failWhenHung(page, 5000, async () =>
      page.evaluate(`Promise.reject(new Error('its own reason'))`),
    )
    await expect(failing).rejects.toThrow('its own reason')
  })
}, 30_000)
