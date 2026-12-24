import { fetchSitemap } from '@/sitemap/fetchSitemap.js'
import { isPageSitemap } from '@/sitemap/isPageSitemap.js'
import { MAX_CHILD_SITEMAPS } from '@/sitemap/MAX_CHILD_SITEMAPS.js'
import { siteAddresses } from '@/sitemap/siteAddresses.js'
import { sitemapLocations } from '@/sitemap/sitemapLocations.js'

/**
 * The addresses listed by the children of a sitemap index. The index is remote
 * content, so only children on the site itself are fetched; `log` says how
 * many were not read, since their pages are not checked.
 */
export const childSitemapPages = async (
  index: string,
  baseUrl: string,
  log: (text: string) => void,
): Promise<string[]> => {
  const children = sitemapLocations(index)
  const documents = await Promise.all(
    siteAddresses(children, baseUrl)
      .slice(0, MAX_CHILD_SITEMAPS)
      .map(async (child) => await fetchSitemap(child, 'manual')),
  )
  const read = documents.filter(
    (xml) => xml !== null && isPageSitemap(xml),
  ) as string[]
  const unread = children.length - read.length
  if (unread > 0)
    log(
      `route-uncovered: ${String(unread)} of ${String(children.length)} child sitemaps not read (at most ${String(MAX_CHILD_SITEMAPS)} are, from this site, one level deep); their pages are not checked\n`,
    )
  return read.flatMap((xml) => sitemapLocations(xml))
}
