import type { Locator, Page } from 'playwright'

import { hasPagerMarkup } from '@/capture/hasPagerMarkup.js'
import { isPagerAddress } from '@/capture/isPagerAddress.js'
import { PAGER_LANDMARK } from '@/capture/PAGER_LANDMARK.js'
import { PAGER_TEXT } from '@/capture/PAGER_TEXT.js'
import { pageTwoLinkOf } from '@/capture/pageTwoLinkOf.js'
import { PREVIOUS_PAGE_NAME } from '@/capture/PREVIOUS_PAGE_NAME.js'

/**
 * Whether a "next" control beside a table pages it, rather than being the next
 * step of a wizard or the next article. A link has to keep to the address it
 * is on; a button, or a link that goes nowhere, needs a sign of a pager.
 */
export const isTablePager = async (
  page: Page,
  main: string,
  next: Locator,
): Promise<boolean> => {
  const href = await next.getAttribute('href')
  if (href !== null && !href.startsWith('#'))
    return (
      isPagerAddress(page.url(), href) ||
      (await pageTwoLinkOf(page, main)) !== null
    )
  if (await next.evaluate(hasPagerMarkup, PAGER_LANDMARK)) return true
  const region = page.locator(main)
  // A first page shows its "previous" disabled; a wizard or a docs page does not.
  const previous = region
    .getByRole('button', { name: PREVIOUS_PAGE_NAME })
    .first()
  if ((await previous.isVisible()) && !(await previous.isEnabled())) return true
  return await region
    .getByRole('button', { name: '2', exact: true })
    .or(region.getByRole('link', { name: '2', exact: true }))
    .or(region.getByText(PAGER_TEXT))
    .first()
    .isVisible()
}
