/**
 * Whether two addresses belong to one site: the same host, or host names that
 * end in the same two labels, as `app.example.com` and `api.example.com` do.
 * shortcut: reads `a.co.uk` and `b.co.uk` as one site; use the public suffix
 * list if a widget there is reported.
 */
export const isSameSite = (address: URL, page: URL): boolean => {
  if (address.hostname === page.hostname) return true
  const site = (hostname: string): string =>
    /[a-z]\.[a-z]+$/i.test(hostname)
      ? hostname.split('.').slice(-2).join('.')
      : hostname
  return site(address.hostname) === site(page.hostname)
}
