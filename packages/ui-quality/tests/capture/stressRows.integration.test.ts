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
      '-\u20AC9,999,999,999.99',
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

  it('exercises marked detail values and leaves controls and unmarked text alone', async () => {
    const browser = await chromium.launch()
    try {
      const page = await browser.newPage()
      await page.setContent(`<main>
        <h1 data-ui-stress="name">Alder</h1>
        <p data-ui-stress="description">Note</p>
        <b data-ui-stress="amount">1.234,56 \u20ac</b>
        <b data-ui-stress="amount">1\u202f234,56 EUR</b>
        <button data-ui-stress="name">Edit</button>
        <div contenteditable data-ui-stress="name">Input</div>
        <div data-ui-stress="name"><span>Nested</span></div>
        <aside data-ui-stress="name" hidden>Hidden</aside>
        <ul><li><span data-ui-stress="name">Oak</span> Unmarked</li></ul>
      </main>`)
      const original = await page.content()
      expect(await stressRows(page, 'main', undefined)).toBeNull()
      expect(await page.content()).toBe(original)
      await stressRows(page, 'main', 'unbroken word')
      expect(await page.locator('h1').textContent()).toMatch(/^\S{200,}$/)
      expect(await page.locator('li span').textContent()).toBe(
        await page.locator('h1').textContent(),
      )
      expect(await page.locator('p').textContent()).toBe('Note')
      await stressRows(page, 'main', 'long name')
      expect((await page.locator('p').textContent())?.length).toBeGreaterThan(
        8000,
      )
      expect(
        await page.locator('button, div, aside').allTextContents(),
      ).toEqual(['Edit', 'Input', 'Nested', 'Hidden'])
      expect(await stressRows(page, 'main', 'maximum amount')).toBe(
        '9.999.999.999,99 \u20ac',
      )
      expect(await page.locator('b').last().textContent()).toBe(
        '9\u202f999\u202f999\u202f999,99 EUR',
      )
      expect(await stressRows(page, 'main', 'zero amount')).toBe('0,00 \u20ac')
      await stressRows(page, 'main', 'empty value')
      expect(await page.locator('h1, p').allTextContents()).toEqual(['', ''])
    } finally {
      await browser.close()
    }
  }, 60_000)
})
