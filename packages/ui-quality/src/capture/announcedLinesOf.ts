import type { Page } from 'playwright'

/** The lines the page announces: its alerts first, then other live regions. */
export const announcedLinesOf = async (page: Page): Promise<string[]> => {
  const texts = await Promise.all(
    [
      '[role="alert"]',
      '[aria-live="assertive"], [aria-live="polite"], [role="status"]',
    ].map(async (selector) =>
      page.locator(selector).filter({ visible: true }).allInnerTexts(),
    ),
  )
  return texts
    .flat()
    .flatMap((text) => text.split('\n'))
    .map((line) => line.trim())
}
