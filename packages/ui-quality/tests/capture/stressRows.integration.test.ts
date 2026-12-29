import { stressRows } from '@/capture/stressRows.js'
import { chromium } from 'playwright'
import { describe, expect, it } from 'vitest'

const row = '<tr><td>2026</td><td>Alder</td><td>\u20AC1,234.50</td></tr>'

describe('stressRows', () => {
  it('writes over the figures and the name of the first row only', async () => {
    const browser = await chromium.launch()
    const page = await browser.newPage()
    await page.setContent(`<main><table>${row.repeat(2)}</table></main>`)
    expect(await stressRows(page, 'main', 'negative amount')).toBe(
      '-\u20AC999,999,999.99',
    )
    expect(await stressRows(page, 'main', 'emoji')).not.toBeNull()
    expect(await page.locator('tr').first().textContent()).toContain(
      '2026Zo\u00EB',
    )
    expect(await page.locator('tr').last().textContent()).toBe(
      '2026Alder\u20AC1,234.50',
    )
    await page.setContent('<main><p>Alder</p></main>')
    expect(await stressRows(page, 'main', 'long name')).toBeNull()
    await browser.close()
  }, 60_000)
})
