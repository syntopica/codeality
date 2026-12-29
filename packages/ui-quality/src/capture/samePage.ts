import { hashRouteOf } from '@/capture/hashRouteOf.js'

/**
 * Whether two addresses name the same page. An exact pathname match but for a
 * slash at the end: a suffix match took `loginPath: "/"` for every address
 * ending in a slash. Under a hash router the pathname is the same everywhere,
 * so the hash routes are compared too.
 */
export const samePage = (
  address: string,
  other: string,
  hashRouted: boolean,
): boolean =>
  new URL(address).pathname.replace(/\/$/, '') ===
    new URL(other).pathname.replace(/\/$/, '') &&
  (!hashRouted || (hashRouteOf(address) ?? '') === (hashRouteOf(other) ?? ''))
