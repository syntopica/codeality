import type { PageSnapshot } from '@/model/PageSnapshot.js'
import { descendantsOf } from '@/rules/descendantsOf.js'
import { MIN_PAGE_COLUMN } from '@/rules/MIN_PAGE_COLUMN.js'

/**
 * The width of the column a page sets its content in: the main region, or the
 * first box in it, when it carries a `max-width` that is reached. Null for a
 * page that fills the window.
 */
export const pageColumnWidth = ({ elements }: PageSnapshot): number | null => {
  const main = elements.find(({ isMain }) => isMain)
  if (!main) return null
  const column = [main, ...descendantsOf(main, elements)].find(
    ({ maxWidth, width }) =>
      width >= MIN_PAGE_COLUMN &&
      maxWidth !== null &&
      maxWidth !== undefined &&
      Math.abs(width - maxWidth) <= 1,
  )
  return column?.width ?? null
}
