import type { Browser } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { checkPrematureEmptyState } from '@/capture/checkPrematureEmptyState.js'
import type { RouteConfig } from '@/config/RouteConfig.js'
import type { ServedSite } from '@tests/ServedSite.js'
import { serveHtmlPages } from '@tests/serveHtmlPages.js'

const FILL = (target: string): string =>
  `fetch('/names').then(() => { ${target}.textContent = 'Invoice 1' })`
const SPINNER = `<style>@keyframes spin { to { transform: rotate(1turn) } }
  .spin { position: fixed; top: 40%; left: 45%; width: 40px; height: 40px; border: 4px solid #333; border-radius: 50%; animation: spin 1s linear infinite }</style>
  <div class="spin" id="loader"></div>`
const PAGES: Record<string, string> = {
  '/no-main': `<div id="app">${SPINNER}</div><script>
    fetch('/names').then(() => { app.innerHTML = '<main>Invoice 1</main>' })</script>`,
  '/empty-main': `${SPINNER}<main></main><script>
    fetch('/names').then(() => { loader.remove(); document.querySelector('main').textContent = 'Invoice 1' })</script>`,
  '/status-outside': `<div role="progressbar" style="width:200px;height:8px"></div><main></main><script>${FILL("document.querySelector('main')")}</script>`,
  '/blank-shell': `<header><img alt="Logo" width="32" height="32"><span style="display:block;width:8px;height:8px;background:red;animation:p 1s infinite"></span></header><style>@keyframes p { to { opacity: 0 } }</style><main></main><script>${FILL("document.querySelector('main')")}</script>`,
  '/app': `<main id="list">No invoices yet</main><script>${FILL('list')}</script>`,
}

describe('the premature empty state check', () => {
  let browser: Browser
  let site: ServedSite
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
    site = await serveHtmlPages(PAGES)
  }, 60_000)
  afterAll(async () => {
    await browser.close()
    site.server.close()
  })

  const subjectsOf = async (path: string): Promise<string[]> => {
    const page = await browser.newPage()
    await page.goto(site.baseUrl + path)
    await page.waitForLoadState('networkidle')
    const route = { path, main: 'main', click: [] } as unknown as RouteConfig
    const found = await checkPrematureEmptyState(page, route, site.baseUrl)
    await page.close()
    return found.map(({ subject }) => subject)
  }

  it.each(['/no-main', '/empty-main', '/status-outside'])(
    'accepts the loader of %s outside the main region',
    async (path) => {
      expect(await subjectsOf(path)).toEqual([])
    },
    30_000,
  )

  it('still reports a blank main region under a header', async () => {
    expect(await subjectsOf('/blank-shell')).toEqual(['blank panel'])
  }, 30_000)

  it('loads a hash route again when the page is already on it', async () => {
    expect(await subjectsOf('/app#/invoices')).toEqual(['No invoices yet'])
  }, 30_000)
})
