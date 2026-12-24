/**
 * Whether a document is a sitemap that lists pages. A single-page site answers
 * a missing file with its HTML and a 200, which lists none.
 */
export const isPageSitemap = (xml: string): boolean => xml.includes('<urlset')
