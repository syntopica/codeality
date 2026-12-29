import { chromium } from 'playwright'
import { describe, expect, it } from 'vitest'

import { listActions } from '@/capture/listActions.js'

describe('the listed actions', () => {
  it('does not name an unlabelled checkbox after its value', async () => {
    const browser = await chromium.launch({ headless: true })
    const page = await browser.newPage()
    await page.setContent(
      '<input type="checkbox"><input type="submit" value="Send">',
    )
    expect((await listActions(page)).map(({ name }) => name)).toEqual([
      '',
      'Send',
    ])
    await browser.close()
  }, 30_000)
})
