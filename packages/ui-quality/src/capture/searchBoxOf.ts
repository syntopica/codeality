import type { Locator, Page } from 'playwright'

/**
 * The visible table search field of the main region, by type, role or
 * placeholder, else by an `aria-label` on a text input that opens with a
 * search or filter word. The label comes second so that a form field such as
 * "Search address" never takes the place of a box found the other ways.
 */
export const searchBoxOf = async (
  page: Page,
  main: string,
): Promise<Locator | null> => {
  const matching = (selectors: string[]): Locator =>
    page.locator(
      selectors
        .map((selector) => `${main} ${selector}:not([role="combobox" i])`)
        .join(', '),
    )
  const marked = matching([
    'input[type="search"]',
    '[role="searchbox"]',
    'input[placeholder*="search" i]',
    'input[placeholder*="buscar" i]',
    'input[placeholder*="filter" i]',
    'input[placeholder*="filtrar" i]',
  ])
  const labelled = matching(
    ['search', 'filter', 'buscar', 'filtrar'].flatMap((word) => [
      `input:not([type])[aria-label^="${word}" i]`,
      `input[type="text" i][aria-label^="${word}" i]`,
    ]),
  )
  const box = ((await marked.count()) > 0 ? marked : labelled).first()
  return (await box.isVisible()) ? box : null
}
