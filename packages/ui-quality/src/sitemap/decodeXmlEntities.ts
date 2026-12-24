import { xmlEntity } from '@/sitemap/xmlEntity.js'

/**
 * XML text with its named and numeric entities decoded, in one pass so that
 * `&amp;lt;` stays the text `&lt;`. An unknown entity is left as written.
 */
export const decodeXmlEntities = (text: string): string =>
  text.replaceAll(
    /&(#x[\dA-Fa-f]+|#\d+|[a-z]+);/g,
    (written, entity: string) => xmlEntity(entity) ?? written,
  )
