import { ConfigError } from '@syntopica/gate-kit/ConfigError'

import { isPlainObject } from '@/inventory/isPlainObject.js'
import { lefthookParserFor } from '@/inventory/lefthookParserFor.js'

/** One lefthook config file as a table, by its extension; empty when it holds none. */
export const parseLefthookFile = (
  path: string,
  text: string,
): Record<string, unknown> => {
  const [type, parse] = lefthookParserFor(path)
  try {
    const config = parse(text)
    return isPlainObject(config) ? config : {}
  } catch (error) {
    throw new ConfigError(
      `${path} is not valid ${type}: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
}
