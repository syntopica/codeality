import type { Browser, Page } from 'playwright'
import { chromium } from 'playwright'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { probePage } from '@tests/probePage.js'

describe('an animation inside an svg', () => {
  let browser: Browser
  let page: Page
  beforeAll(async () => {
    browser = await chromium.launch({ headless: true })
    page = await browser.newPage()
  }, 60_000)
  afterAll(async () => browser.close())

  it('reads a gradient stop and a clip shape without failing the probe', async () => {
    const { animations } = await probePage(
      page,
      `<style>@keyframes fade { to { opacity: 0 } } stop, clipPath rect { animation: fade 100s infinite }</style>
      <main><svg width="40" height="40"><defs><linearGradient id="g"><stop offset="0"/></linearGradient>
      <clipPath id="c"><rect width="10" height="10"/></clipPath></defs><rect width="40" height="40" fill="url(#g)"/></svg></main>`,
    )
    expect(animations.map(({ width }) => width)).toEqual([10])
  }, 30_000)
})
