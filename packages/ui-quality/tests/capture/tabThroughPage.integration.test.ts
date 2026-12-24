import { chromium } from 'playwright'
import { expect, it } from 'vitest'

import { tabThroughPage } from '@/capture/tabThroughPage.js'
import { probePage } from '@tests/probePage.js'

it('walks through the parts of a date or time field to the controls after it', async () => {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage()
    const stopsAt = async (type: string) => {
      const { elements } = await probePage(
        page,
        `<main><input type="${type}"><button>Save</button><a href="#">Back</a></main>`,
      )
      return (await tabThroughPage(page)).map(
        ({ element }) => elements[element]?.tag,
      )
    }
    const all = ['input', 'button', 'a']
    expect(await stopsAt('text')).toEqual(all)
    expect(await stopsAt('date')).toEqual(all)
    expect(await stopsAt('datetime-local')).toEqual(all)
  } finally {
    await browser.close()
  }
}, 60_000)
