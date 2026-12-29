/** A request path with the keys of its query and none of their values. */
export const valuelessPath = (path: string): string => {
  const [pathname = '', ...query] = path.split('?')
  const keys = [...new URLSearchParams(query.join('?')).keys()]
  return keys.length === 0 ? pathname : `${pathname}?${keys.join('&')}`
}
