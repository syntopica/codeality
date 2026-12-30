import type { Page } from 'playwright'

/**
 * Opens an empty page at an address without asking its server, and tells
 * whether it got there. A failed navigation is followed by one of Chromium's
 * own to an error page, which interrupts the first `goto` that comes after, so
 * it is tried again.
 */
export const openBlankPage = async (
  page: Page,
  url: string,
): Promise<boolean> => {
  await page.route(url, async (route) =>
    route.fulfill({ contentType: 'text/html', body: '' }),
  )
  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const opened = await page
        .goto(url)
        .then(() => true)
        .catch(() => false)
      if (opened && page.url() === url) return true
    }
    return false
  } finally {
    await page.unroute(url)
  }
}
