/** Whether a document lists other sitemaps instead of pages. */
export const isSitemapIndex = (xml: string): boolean =>
  xml.includes('<sitemapindex')
