import { AFFECTED_CONFIG_FILE } from '@/model/AFFECTED_CONFIG_FILE.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/** The parsed `codeality-test.json`, an object with known keys only: a mistyped `widen` would silently run fewer tests. */
export const affectedDocumentFrom = (text: string): Record<string, unknown> => {
  const known = ['ignore', 'widen', 'map']
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (error) {
    throw new ConfigError(
      `${AFFECTED_CONFIG_FILE}: ${(error as Error).message}`,
    )
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    throw new ConfigError(`${AFFECTED_CONFIG_FILE}: must be a JSON object`)
  const unknown = Object.keys(raw).find((key) => !known.includes(key))
  if (unknown !== undefined)
    throw new ConfigError(
      `${AFFECTED_CONFIG_FILE}: unknown key "${unknown}"; expected ${known.join(', ')}`,
    )
  return raw as Record<string, unknown>
}
