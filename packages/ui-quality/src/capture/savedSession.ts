import { existsSync } from 'node:fs'

import type { BrowserContextOptions } from 'playwright'

import { assertSessionFile } from '@/capture/assertSessionFile.js'

/**
 * The context option that loads a saved session, once there is one. Checked
 * here as well as up front, because a run of selected routes skips that check.
 */
export const savedSession = (
  statePath: string | null | undefined,
): Pick<BrowserContextOptions, 'storageState'> => {
  if (!statePath || !existsSync(statePath)) return {}
  assertSessionFile(statePath)
  return { storageState: statePath }
}
