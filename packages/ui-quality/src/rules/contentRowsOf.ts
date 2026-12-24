import type { ContentItem } from '@/rules/ContentItem.js'
import { holdsCentreOf } from '@/rules/holdsCentreOf.js'

/** The items grouped into the rows they are laid out in, each row from left to right. */
export const contentRowsOf = (items: ContentItem[]): ContentItem[][] => {
  const rows: ContentItem[][] = []
  for (const item of items) {
    const row = rows.find((known) =>
      known.some(
        (other) => holdsCentreOf(other, item) || holdsCentreOf(item, other),
      ),
    )
    if (row) row.push(item)
    else rows.push([item])
  }
  return rows.map((row) => row.toSorted((a, b) => a.left - b.left))
}
