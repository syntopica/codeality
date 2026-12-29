import { OPERATION_KEYS } from '@/rules/OPERATION_KEYS.js'
import { OPERATION_NAME } from '@/rules/OPERATION_NAME.js'

/**
 * A request path with its query values replaced, because a token or a signed-URL
 * signature would otherwise reach the CI log and the report. A part without `=`
 * is replaced whole: it may be the value itself. The name of an operation stays,
 * as it does in the fingerprint.
 */
export const maskedQuery = (path: string): string => {
  const start = path.indexOf('?')
  if (start === -1) return path
  const parameters = path
    .slice(start + 1)
    .split('&')
    .map((part) => {
      const split = part.indexOf('=') + 1
      const kept =
        OPERATION_KEYS.has(part.slice(0, Math.max(split - 1, 0))) &&
        OPERATION_NAME.test(part.slice(split))
      return part && !kept ? `${part.slice(0, split)}*` : part
    })
  return `${path.slice(0, start + 1)}${parameters.join('&')}`
}
