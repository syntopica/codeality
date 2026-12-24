/**
 * Whether two addresses name the same document. An exact pathname match but for
 * a slash at the end: a suffix match took `loginPath: "/"` for every address
 * ending in a slash.
 */
export const samePathname = (address: string, other: string): boolean =>
  new URL(address).pathname.replace(/\/$/, '') ===
  new URL(other).pathname.replace(/\/$/, '')
