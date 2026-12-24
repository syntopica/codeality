import { childSitemapPages } from '@/sitemap/childSitemapPages.js'
import { fetchSitemap } from '@/sitemap/fetchSitemap.js'
import { isSitemapIndex } from '@/sitemap/isSitemapIndex.js'
import { siteAddresses } from '@/sitemap/siteAddresses.js'
import { sitemapLocations } from '@/sitemap/sitemapLocations.js'

/**
 * The pages of the site that `baseUrl/sitemap.xml` lists, following one level
 * of a sitemap index; empty when the site publishes none. What is left out is
 * said through `log`, so a silent run means every listed page was compared.
 */
export const sitemapPages = async (
  baseUrl: string,
  log: (text: string) => void,
): Promise<string[]> => {
  const root = await fetchSitemap(`${baseUrl}/sitemap.xml`)
  if (root === null) return []
  const listed = isSitemapIndex(root)
    ? await childSitemapPages(root, baseUrl, log)
    : sitemapLocations(root)
  const pages = siteAddresses(listed, baseUrl)
  const elsewhere = listed.length - pages.length
  if (elsewhere > 0)
    log(
      `route-uncovered: ${String(elsewhere)} of ${String(listed.length)} sitemap pages are on another site and are not checked\n`,
    )
  return pages
}
