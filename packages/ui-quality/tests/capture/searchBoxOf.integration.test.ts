import { chromium } from 'playwright'
import { describe, expect, it } from 'vitest'

import { searchBoxOf } from '@/capture/searchBoxOf.js'

describe('searchBoxOf', () => {
  it('finds the table search after an editable option picker', async () => {
    const browser = await chromium.launch({ headless: true })
    try {
      const page = await browser.newPage()
      await page.setContent(`
        <main>
          <input type="search" role="combobox" aria-expanded="true"
            aria-controls="options" aria-autocomplete="list"
            aria-label="Find a date range" placeholder="Buscar…" />
          <div role="listbox" id="options" aria-label="Date ranges">
            <div role="option">Today</div>
          </div>
          <input type="search" aria-label="Search customers" />
          <table aria-label="Customers"></table>
        </main>
      `)
      const search = await searchBoxOf(page, 'main')
      expect(await search?.getAttribute('aria-label')).toBe('Search customers')
    } finally {
      await browser.close()
    }
  })

  it('finds a text input named only by its aria-label', async () => {
    const browser = await chromium.launch({ headless: true })
    try {
      const page = await browser.newPage()
      await page.setContent(`
        <main>
          <input type="checkbox" aria-label="Filter archived" />
          <input aria-label="Customer name" />
          <input type="text" aria-label="Filtrar clientes" />
          <table aria-label="Customers"></table>
        </main>
      `)
      const search = await searchBoxOf(page, 'main')
      expect(await search?.getAttribute('aria-label')).toBe('Filtrar clientes')
    } finally {
      await browser.close()
    }
  })

  it('prefers a marked search box to an earlier labelled field', async () => {
    const browser = await chromium.launch({ headless: true })
    try {
      const page = await browser.newPage()
      await page.setContent(`
        <main>
          <input aria-label="Search address" />
          <input placeholder="Search customers" />
          <table aria-label="Customers"></table>
        </main>
      `)
      const search = await searchBoxOf(page, 'main')
      expect(await search?.getAttribute('placeholder')).toBe('Search customers')
    } finally {
      await browser.close()
    }
  })
})
