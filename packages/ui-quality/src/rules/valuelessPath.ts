import { OPERATION_KEYS } from '@/rules/OPERATION_KEYS.js'
import { OPERATION_NAME } from '@/rules/OPERATION_NAME.js'

/**
 * A request path with the keys of its query and none of their values, except
 * the name of an operation, which tells two requests to one path apart. A key
 * that is only a number is a cache-buster and is left out.
 */
export const valuelessPath = (path: string): string => {
  const [pathname = '', ...query] = path.split('?')
  const keys = [...new URLSearchParams(query.join('?'))]
    .filter(([key]) => !/^\d+$/.test(key))
    .map(([key, value]) =>
      OPERATION_KEYS.has(key) && OPERATION_NAME.test(value)
        ? `${key}=${value}`
        : key,
    )
  return keys.length === 0 ? pathname : `${pathname}?${keys.join('&')}`
}
