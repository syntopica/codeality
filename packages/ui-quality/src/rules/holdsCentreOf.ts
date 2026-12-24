import type { ContentItem } from '@/rules/ContentItem.js'

/** The middle of `b` lies beside `a`: they share a row even when rounding makes stacked items touch. */
export const holdsCentreOf = (a: ContentItem, b: ContentItem): boolean => {
  const centre = (b.top + b.bottom) / 2
  return a.top < centre && centre < a.bottom
}
