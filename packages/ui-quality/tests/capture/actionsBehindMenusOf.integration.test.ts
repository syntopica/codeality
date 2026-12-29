import type { Browser } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { actionsBehindMenusOf } from '@/capture/actionsBehindMenusOf.js'

const ON_ESCAPE = (id: string): string =>
  `addEventListener('keydown', ({ key }) => { if (key === 'Escape') ${id}.hidden = true })`

describe('the actions behind menus', () => {
  let browser: Browser
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
  }, 60_000)
  afterAll(async () => browser.close())

  const actionsOf = async (html: string): Promise<string[]> => {
    const page = await browser.newPage()
    await page.setContent(html)
    const actions = await actionsBehindMenusOf(page)
    await page.close()
    return actions
  }

  it('waits for a menu that fills after it opens', async () => {
    const actions =
      await actionsOf(`<button aria-haspopup="menu">More</button><div id="menu"></div>
      <script>document.querySelector('button').onclick = () => setTimeout(() => { menu.innerHTML = '<button>Export</button>' }, 400)</script>`)
    expect(actions).toContain('Export')
  }, 30_000)

  it('opens the sections of a drawer before closing it', async () => {
    const actions =
      await actionsOf(`<button aria-haspopup="dialog">Menu</button>
      <div id="drawer" hidden><details><summary>Admin</summary><button>Audit log</button></details></div>
      <script>document.querySelector('button').onclick = () => { drawer.hidden = false }; ${ON_ESCAPE('drawer')}</script>`)
    expect(actions).toContain('Audit log')
  }, 30_000)

  it('leaves out what a navigating button leads to', async () => {
    const actions = await actionsOf(`<button aria-haspopup="true">More</button>
      <script>document.querySelector('button').onclick = () => { location.hash = 'next'; document.body.innerHTML = '<button>Other page</button>' }</script>`)
    expect(actions).not.toContain('Other page')
  }, 30_000)

  it('opens a row menu named as the header one', async () => {
    const actions =
      await actionsOf(`<header><button aria-haspopup="menu" aria-label="⋯">⋯</button></header>
      <table><tr><td><button aria-haspopup="menu" aria-label="⋯" id="row">⋯</button></td></tr></table><div id="menu"></div>
      <script>row.onclick = () => { menu.innerHTML = '<button>Archive</button>' }</script>`)
    expect(actions).toContain('Archive')
  }, 30_000)
})
