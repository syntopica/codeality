import { blockSelectionWrites } from '@/capture/blockSelectionWrites.js'
import { markRowCheckboxes } from '@/capture/markRowCheckboxes.js'
import { toggleRows } from '@/capture/toggleRows.js'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const URL = 'http://site.test/'
const list = (
  box: string,
) => `<main><ul>${`<li>${box} Alder</li>`.repeat(2)}</ul>
  <script>addEventListener('change', () => fetch('/save', { method: 'POST' }))</script></main>`

describe('row checkboxes', () => {
  let browser: Awaited<ReturnType<typeof chromium.launch>>
  beforeAll(async () => {
    browser = await chromium.launch()
  })
  afterAll(async () => {
    await browser.close()
  })

  it('keeps the write of a setting off the server and says it was one', async () => {
    const page = await browser.newPage()
    let writes = 0
    await page.context().route('**/*', async (route) => {
      if (route.request().method() === 'POST') writes += 1
      await route.fulfill({
        contentType: 'text/html',
        body: list('<input type="checkbox">'),
      })
    })
    await page.goto(URL)
    expect(
      await toggleRows(page, 'main', 1, await blockSelectionWrites(page)),
    ).toBe(true)
    expect(writes).toBe(0)
    await page.close()
  })

  it('leaves switches out and sees a box already ticked', async () => {
    const page = await browser.newPage()
    await page.setContent(list('<input type="checkbox" role="switch">'))
    expect(await markRowCheckboxes(page, 'main')).toEqual({
      count: 0,
      ticked: false,
    })
    await page.setContent(list('<input type="checkbox" checked>'))
    expect(await markRowCheckboxes(page, 'main')).toEqual({
      count: 2,
      ticked: true,
    })
    await page.close()
  })
})
