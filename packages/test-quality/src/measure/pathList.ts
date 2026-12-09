import { ConfigError } from '@syntopica/gate-kit/ConfigError'

import { isStringList } from '@/affected/isStringList.js'

/** A single path or a JSON array, preserving spaces and globs without a shell. */
export const pathList = (
  value: string | boolean | undefined,
  option: string,
): string[] => {
  if (typeof value !== 'string') return []
  try {
    const paths: unknown = value.startsWith('[') ? JSON.parse(value) : [value]
    if (
      isStringList(paths) &&
      paths.length &&
      paths.every((path) => path.trim() && !path.startsWith('-'))
    )
      return paths
  } catch {
    /* Report a CLI configuration error for malformed JSON as well. */
  }
  throw new ConfigError(
    `${option} needs a nonempty path or JSON array of paths`,
  )
}
