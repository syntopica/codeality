import { matchesGlob } from 'node:path'

import type { Page } from 'playwright'

import { hashRouteOf } from '@/capture/hashRouteOf.js'
import type { RouteRequest } from '@/capture/RouteRequest.js'
import { samePage } from '@/capture/samePage.js'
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
  const loginUrl = auth && baseUrl + auth.loginPath
  const hashRouted = [asked, loginUrl].some(
    (at) => at !== null && hashRouteOf(at) !== null,
  )
  if (samePage(asked, page.url(), hashRouted)) return
  if (loginUrl && samePage(asked, loginUrl, hashRouted)) return
  const { pathname, hash } = new URL(page.url())
  const [hashPath = ''] = hash.split('?')
  const arrived = hashRouted ? pathname + hashPath : pathname
  if (route.redirectsTo) {
    const base = new URL(baseUrl).pathname.replace(/\/$/, '')
    const target = route.redirectsTo.includes('#')
      ? pathname + hashPath
      : pathname
    if (matchesGlob(target, base + route.redirectsTo)) return
  }
  throw new Error(
    `${route.path} led to ${arrived}; set routes[].redirectsTo when that is intended`,
  )
}
