import { decodeXmlEntities } from '@/sitemap/decodeXmlEntities.js'

/** Every `<loc>` of a sitemap or sitemap index, out of CDATA or decoded. */
export const sitemapLocations = (xml: string): string[] =>
  [
    ...xml.matchAll(/<loc>(?:\s*<!\[CDATA\[([^<]*)\]\]>\s*|([^<]*))<\/loc>/g),
  ].map(([, literal, text]) =>
    (literal ?? decodeXmlEntities(text ?? '')).trim(),
  )
