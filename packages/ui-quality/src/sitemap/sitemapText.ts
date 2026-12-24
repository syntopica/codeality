import { gunzipSync } from 'node:zlib'

import { MAX_SITEMAP_BYTES } from '@/sitemap/MAX_SITEMAP_BYTES.js'

/**
 * The text of a sitemap file, decompressed when it starts with the gzip mark:
 * a `.xml.gz` served as a file arrives compressed. Null when it is corrupt or
 * passes `MAX_SITEMAP_BYTES` once decompressed.
 */
export const sitemapText = (body: Buffer): string | null => {
  if (body[0] !== 0x1f || body[1] !== 0x8b) return body.toString('utf8')
  try {
    return gunzipSync(body, { maxOutputLength: MAX_SITEMAP_BYTES }).toString(
      'utf8',
    )
  } catch {
    return null
  }
}
