import type { ContentItem } from '@/rules/ContentItem.js'
import { MAX_CONTENT_GAP } from '@/rules/MAX_CONTENT_GAP.js'

/**
 * The width a row's items need side by side: what each needs plus the spacing
 * between them. A distance wider than the spacing, as `space-between` leaves,
 * is spare room. Items may overlap: an inline link lies inside the text around
 * it. Null when one item's need cannot be told.
 */
export const rowContentWidth = (
  row: ContentItem[],
  gap: number,
): number | null => {
  const widestGap = Math.max(gap, MAX_CONTENT_GAP)
  let total = 0
  let end = row[0]?.left ?? 0
  for (const { left, right, needs } of row) {
    if (needs === null) return null
    const spacing = Math.max(0, Math.min(left - end, widestGap))
    const added = Math.max(0, right - Math.max(left, end))
    const spare = right - left - needs
    total += spacing + added - spare
    end = Math.max(end, right)
  }
  return total
}
