import type { Page } from 'playwright'
import { chromium } from 'playwright'

/** Runs `use` on a page of a fresh browser, closed whatever happens. */
export const withPage = async <Result>(
  use: (page: Page) => Promise<Result>,
): Promise<Result> => {
  const browser = await chromium.launch({ headless: true })
  try {
    return await use(await browser.newPage())
  } finally {
    await browser.close()
  }
}
