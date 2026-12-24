import { join } from 'node:path'

import { affectedDocumentFrom } from '@/affected/affectedDocumentFrom.js'
import { isStringList } from '@/affected/isStringList.js'
import type { CommandIo } from '@/commands/CommandIo.js'
import { AFFECTED_CONFIG_FILE } from '@/model/AFFECTED_CONFIG_FILE.js'
import type { AffectedConfig } from '@/model/AffectedConfig.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/** The project's `codeality-test.json`, or an empty one when it is absent. */
export const readAffectedConfig = (io: CommandIo): AffectedConfig => {
  const text = io.readText(join(io.root, AFFECTED_CONFIG_FILE))
  if (text === undefined) return { widen: [], map: [] }
  const raw = affectedDocumentFrom(text)
  const ignore = raw['ignore'] ?? []
  const widen = raw['widen'] ?? []
  const map = raw['map'] ?? []
  const valid =
    isStringList(ignore) &&
    isStringList(widen) &&
    Array.isArray(map) &&
    map.every(
      (entry: Record<string, unknown>) =>
        typeof entry['when'] === 'string' && isStringList(entry['to']),
    )
  if (!valid) {
    throw new ConfigError(
      `${AFFECTED_CONFIG_FILE}: expected { "ignore": string[], "widen": string[], "map": { "when": string, "to": string[] }[] }`,
    )
  }
  return { ignore, widen, map: map as AffectedConfig['map'] }
}
