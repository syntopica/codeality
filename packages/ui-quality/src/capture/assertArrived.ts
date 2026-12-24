import { matchesGlob } from 'node:path'

import type { Page } from 'playwright'

import type { RouteRequest } from '@/capture/RouteRequest.js'
import { samePathname } from '@/capture/samePathname.js'
import type { RouteConfig } from '@/config/RouteConfig.js'

/**
 * Throws when the page is not the route asked for: a private route sent to a
 * sign-in page was measured, and passed, under its own name. A slash at the end
 * is no other page, and the login page of a signed-in run leads elsewhere by
 * design.
 */
export const assertArrived = (
  page: Page,
  route: RouteConfig,
  { baseUrl, auth }: RouteRequest,
): void => {
  const asked = baseUrl + route.path
  if (samePathname(asked, page.url())) return
  if (auth && samePathname(asked, baseUrl + auth.loginPath)) return
  const { pathname } = new URL(page.url())
  if (route.redirectsTo) {
    const base = new URL(baseUrl).pathname.replace(/\/$/, '')
    if (matchesGlob(pathname, base + route.redirectsTo)) return
  }
  throw new Error(
    `${route.path} led to ${pathname}; set routes[].redirectsTo when that is intended`,
  )
}
