import { isOnSite } from '@/sitemap/isOnSite.js'
import { isWebUrl } from '@/sitemap/isWebUrl.js'

/**
 * The addresses of a sitemap that belong to the site under test. A framework
 * writes the production host even when the site runs on localhost, so when none
 * is on the site, those on the host of the first one are moved to it by path.
 * Nothing else is kept: no request ever leaves the site.
 */
export const siteAddresses = (
  addresses: string[],
  baseUrl: string,
): string[] => {
  const onSite = addresses.filter((address) => isOnSite(address, baseUrl))
  if (onSite.length > 0 || !URL.canParse(baseUrl)) return onSite
  const base = new URL(baseUrl)
  if (!isWebUrl(base)) return []
  const published = addresses
    .filter((address) => URL.canParse(address))
    .map((address) => new URL(address))
    .filter((url) => isWebUrl(url))
  return published
    .filter((url) => url.host === published[0]?.host)
    .map((url) => `${base.origin}${url.pathname}${url.search}`)
}
