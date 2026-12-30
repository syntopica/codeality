import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { Page } from 'playwright'
import { expect, it } from 'vitest'

import { openRouteFresh } from '@/capture/openRouteFresh.js'
import { parkPage } from '@/capture/parkPage.js'
import { REPLACED_STORAGE_KEY } from '@/capture/REPLACED_STORAGE_KEY.js'
import { withPage } from '@tests/withPage.js'

const request = {
  baseUrl: 'http://fixture.test',
  auth: null,
  statePath: '',
  signIn: { form: null, signedIn: new WeakSet<Page>() },
}

const plainRoute = {
  redirectsTo: null,
  main: 'main',
  waitFor: null,
  click: [],
  scroll: null,
  hover: null,
  focus: null,
}

const LEAVES = `<script>location.href = 'http://other.test/'</script>`
const HANGS = `<script>for (;;);</script>`

/** What the second route finds in storage after the first one failed. */
const storageAfter = async (firstBody: string): Promise<unknown> =>
  withPage(async (page) => {
    page.setDefaultNavigationTimeout(3000)
    await page.route('http://other.test/**', async (route) =>
      route.fulfill({ contentType: 'text/html', body: '<p>Sign in</p>' }),
    )
    await page.route('http://fixture.test/**', async (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: route.request().url().endsWith('/first')
          ? firstBody
          : '<p>Ok</p>',
      }),
    )
    await page.goto('http://fixture.test/')
    await page.evaluate(`localStorage.setItem('theme', 'dark')`)
    const first = {
      ...plainRoute,
      path: '/first',
      localStorage: { theme: 'light', view: 'sales' },
    }
    await expect(openRouteFresh(page, first, request)).rejects.toThrow()
    await parkPage(page)
    const second = {
      ...plainRoute,
      path: '/second',
      localStorage: { tab: 'open' },
    }
    await openRouteFresh(page, second, request)
    return page.evaluate(
      `(({ '${REPLACED_STORAGE_KEY}': note, ...own }) => own)(localStorage)`,
    )
  })

it.each([
  ['ends on another origin', LEAVES],
  ['hangs', HANGS],
])(
  'opens a route with its own storage after one that %s',
  async (_, body) => {
    expect(await storageAfter(body)).toEqual({ theme: 'dark', tab: 'open' })
  },
  30_000,
)

it('restores the storage of a site opened from files once its page was left', async () => {
  const site = mkdtempSync(join(tmpdir(), 'uiq-site-'))
  writeFileSync(join(site, 'first.html'), '<p>Ok</p>')
  writeFileSync(join(site, 'second.html'), '<p>Ok</p>')
  const files = { ...request, baseUrl: `file://${site}` }
  const stored = await withPage(async (page) => {
    const first = {
      ...plainRoute,
      path: '/first.html',
      localStorage: { view: 'sales' },
    }
    await openRouteFresh(page, first, files)
    // Where a route that failed leaves its page when the restore did not run.
    await page.goto('about:blank')
    const second = { ...plainRoute, path: '/second.html', localStorage: {} }
    await openRouteFresh(page, second, files)
    return page.evaluate(`({ ...localStorage })`)
  })
  expect(stored).toEqual({})
})
