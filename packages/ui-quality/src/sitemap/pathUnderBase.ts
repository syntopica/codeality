/**
 * The path and query of `address` below the path of `baseUrl`, or null when it
 * is outside it: `/escuelas` is not under a base that ends in `/es`.
 */
export const pathUnderBase = (
  address: string,
  baseUrl: string,
): string | null => {
  if (!URL.canParse(address) || !URL.canParse(baseUrl)) return null
  const { pathname, search } = new URL(address)
  const basePath = new URL(baseUrl).pathname.replace(/\/$/, '')
  if (pathname !== basePath && !pathname.startsWith(`${basePath}/`)) return null
  return `${pathname.slice(basePath.length) || '/'}${search}`
}
