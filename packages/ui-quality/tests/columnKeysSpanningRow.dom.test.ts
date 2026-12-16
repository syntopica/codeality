import { columnOrderOf } from '@/behaviour/columnOrderOf.js'
import { columnKeys } from '@/capture/columnKeys.js'
import { chromium } from 'playwright'
import { expect, it } from 'vitest'

it('leaves a row that spans the table out of the column order', async () => {
  const browser = await chromium.launch({ headless: true, timeout: 15000 })
  try {
    const page = await browser.newPage()
    await page.setContent(`<table><tbody>
      <tr><td colspan="1">Beta</td><td>1</td></tr>
      <tr><td>Gamma</td><td>2</td></tr>
      <tr><td colspan="2">Closed accounts (14)</td></tr>
    </tbody></table>`)
    const keys = await columnKeys(page.locator('table'), 0)
    expect(keys).toHaveLength(2)
    expect(columnOrderOf(keys)).toBe('asc')
  } finally {
    await browser.close()
  }
})
