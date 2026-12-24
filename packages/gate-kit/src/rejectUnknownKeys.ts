import { ConfigError } from './ConfigError.js'

/** ConfigError naming the first key of a configuration section nobody reads: a typing error would otherwise switch a check off in silence. */
export const rejectUnknownKeys = (
  section: Record<string, unknown>,
  known: Iterable<string>,
  where = '',
): void => {
  const names = new Set(known)
  const unknown = Object.keys(section).find((key) => !names.has(key))
  if (unknown === undefined) return
  const path = where === '' ? unknown : `${where}.${unknown}`
  throw new ConfigError(
    `unknown key "${path}"; expected ${[...names].join(', ')}`,
  )
}
