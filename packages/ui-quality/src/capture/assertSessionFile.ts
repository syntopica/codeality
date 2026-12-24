import { readFileSync } from 'node:fs'

import { expectConfig } from '@/config/expectConfig.js'
import { isRecord } from '@/config/isRecord.js'

/**
 * Fails as configuration when a saved session is not one Playwright can load,
 * which it would report as a browser failure. The parser's own message quotes
 * the file, which holds cookies, so it is left out.
 */
export const assertSessionFile = (statePath: string): void => {
  let state: unknown
  try {
    state = JSON.parse(readFileSync(statePath, 'utf8'))
  } catch {
    state = undefined
  }
  expectConfig(
    state !== undefined,
    `session file ${statePath} is not readable as JSON; mint the session again`,
  )
  expectConfig(
    isRecord(state) &&
      [state['cookies'], state['origins']].every(
        (list) => list === undefined || Array.isArray(list),
      ),
    `session file ${statePath} is not a Playwright storage state; mint the session again`,
  )
}
