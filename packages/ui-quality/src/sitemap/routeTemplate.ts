import { decodedSegment } from '@/sitemap/decodedSegment.js'

/**
 * The group a page belongs to: its first path segment, with `/*` when it goes
 * deeper (`/artistas/alba` is `/artistas/*`), so one route covers every page
 * rendered by the same template. The segment is decoded: a sitemap encodes the
 * accent that a configured route writes plainly.
 */
export const routeTemplate = (path: string): string => {
  const segments = path.split(/[?#]/)[0]?.split('/').filter(Boolean) ?? []
  if (segments[0] === undefined) return '/'
  const first = decodedSegment(segments[0])
  return segments.length > 1 ? `/${first}/*` : `/${first}`
}
