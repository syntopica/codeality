import { decodedUrlPassword } from '@/postgres/decodedUrlPassword.js'
import { isPasswordPair } from '@/postgres/isPasswordPair.js'

/**
 * Removes the password from `url`, whether in the user info or in a
 * `?password=` parameter, and returns it decoded; undefined when there is none.
 * The raw query is edited, not `searchParams`: that writes every space as `+`,
 * which libpq does not decode. Of a repeated parameter the last one counts, as
 * in libpq.
 */
export const takeUrlPassword = (
  url: URL,
  source: string,
): string | undefined => {
  const pairs = url.search.slice(1).split('&')
  const parameter = pairs.findLast(isPasswordPair)
  if (parameter !== undefined)
    url.search = pairs.filter((pair) => !isPasswordPair(pair)).join('&')
  const encoded = url.password
  url.password = ''
  if (encoded) return decodedUrlPassword(encoded, source)
  return parameter === undefined
    ? undefined
    : decodedUrlPassword(parameter.split('=').slice(1).join('='), source)
}
