import type { Browser, Page } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { checkFiltering } from '@/capture/checkFiltering.js'
import { checkInteractionShift } from '@/capture/checkInteractionShift.js'
import { checkPagination } from '@/capture/checkPagination.js'
import { checkSorting } from '@/capture/checkSorting.js'

const NAMES = ['Grace', 'Ada', 'Linus', 'Edsger', 'Barbara', 'Donald']
const TABLE = `<table><thead><tr><th><button id="name">Name</button></th><th><button disabled>Age</button></th></tr></thead>
  <tbody>${NAMES.map((name) => `<tr><td>${name}</td><td>1</td></tr>`).join('')}</tbody></table>`
const SEARCH = (effect: string) =>
  `<main><input type="search" oninput="for (const row of document.querySelectorAll('tbody tr')) ${effect}">${TABLE}</main>`
const HIDE = 'row.hidden = !row.textContent.includes(this.value)'

describe('using the main table', () => {
  let browser: Browser
  let page: Page
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
    page = await browser.newPage()
  }, 60_000)
  afterAll(async () => browser.close())
  const pressed = async () =>
    page.evaluate<string[]>(
      "[...document.querySelectorAll('[aria-pressed]')].map((option) => option.getAttribute('aria-pressed'))",
    )

  it('accepts a search that hides rows, and reports one that does nothing', async () => {
    const table = page.locator('table')
    await page.setContent(SEARCH(HIDE))
    expect(await checkFiltering(page, 'main', table)).toEqual([])
    await page.setContent(SEARCH('void row'))
    expect(await checkFiltering(page, 'main', table)).toHaveLength(1)
  })

  it('does not count hidden rows as rows without a pager', async () => {
    const rows = (hidden: string) =>
      `<tr ${hidden}><td>Row</td></tr>`.repeat(400)
    const table = page.locator('table')
    await page.setContent(`<main><table>${rows('hidden')}</table></main>`)
    expect(await checkPagination(page, 'main', table)).toEqual([])
    await page.setContent(`<main><table>${rows('')}</table></main>`)
    expect(await checkPagination(page, 'main', table)).toHaveLength(1)
  })

  it('keeps what a header showed when a later one cannot be clicked', async () => {
    const shuffle =
      "document.querySelector('tbody').append(document.querySelector('tbody tr'))"
    await page.setContent(
      `<main>${TABLE}</main><script>document.getElementById('name').onclick = () => ${shuffle}</script>`,
    )
    const failures = await checkSorting(page, page.locator('table'))
    expect(failures.map(({ subject }) => subject)).toEqual([
      expect.stringContaining('Name'),
    ])
  }, 30_000)

  it('puts every toggle back as it was', async () => {
    const group = (states: string[], handler: string) =>
      `<main><div role="group">${states.map((state) => `<button aria-pressed="${state}">Option</button>`).join('')}</div></main>
      <script>for (const option of document.querySelectorAll('button')) option.onclick = () => { ${handler} }</script>`
    const independent = ['false', 'true', 'false']
    await page.setContent(
      group(
        independent,
        "option.setAttribute('aria-pressed', String(option.getAttribute('aria-pressed') !== 'true'))",
      ),
    )
    await checkInteractionShift(page, 'main')
    expect(await pressed()).toEqual(independent)
    const single = [...Array<string>(12).fill('false'), 'true']
    await page.setContent(
      group(
        single,
        "for (const other of document.querySelectorAll('button')) other.setAttribute('aria-pressed', String(other === option))",
      ),
    )
    await checkInteractionShift(page, 'main')
    expect(await pressed()).toEqual(single)
  }, 30_000)
})
