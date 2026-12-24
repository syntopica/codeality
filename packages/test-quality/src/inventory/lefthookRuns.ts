import { ConfigError } from '@syntopica/gate-kit/ConfigError'
import { parse } from 'yaml'

import { nestedRuns } from '@/inventory/nestedRuns.js'

/** Every `run` text under one hook of a `lefthook.yml`, behind a `cd` to its `root:`. */
export const lefthookRuns = (hook: string, text: string): string[] => {
  let config: unknown
  try {
    config = parse(text, { merge: true })
  } catch (error) {
    throw new ConfigError(
      `lefthook.yml is not valid YAML: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
  if (typeof config !== 'object' || config === null) return []
  return nestedRuns((config as Record<string, unknown>)[hook])
}
