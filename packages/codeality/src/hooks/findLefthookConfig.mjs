import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { LEFTHOOK_CONFIG_NAMES } from './lefthookConfigNames.mjs'

/** The lefthook config of a repository, `{ path, text }`, or null. */
export async function findLefthookConfig(repoRoot) {
  for (const path of LEFTHOOK_CONFIG_NAMES) {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- a fixed name in the repository
      return { path, text: await readFile(resolve(repoRoot, path), 'utf8') }
    } catch {
      /* next name */
    }
  }
  return null
}
