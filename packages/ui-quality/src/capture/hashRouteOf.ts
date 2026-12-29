/**
 * The route a hash router reads from an address (`#/orders`, `#!/orders`),
 * without its query or a slash at the end. Null for a plain anchor.
 */
export const hashRouteOf = (address: string): string | null => {
  const route = /^#!?(\/[^?]*)/.exec(new URL(address).hash)?.[1]
  return route === undefined ? null : route.replace(/\/$/, '')
}
