import { join } from 'node:path'

import { readProjectFile } from '../config/readProjectFile.mjs'
import { lefthookScriptNames } from './lefthookScriptNames.mjs'

const COMMENT_LINE = /^\s*#.*$/gm

/**
 * The text of each script file one lefthook hook runs, without comment lines.
 * A file that is missing or cannot be read is left out.
 */
export async function readLefthookScripts(repoRoot, hook, config) {
  const directory = String(config.source_dir ?? '.lefthook')
  const texts = await Promise.all(
    lefthookScriptNames(config[hook]).map(async (name) => {
      try {
        return await readProjectFile(repoRoot, join(directory, hook, name))
      } catch {
        return null
      }
    }),
  )
  return texts
    .filter((text) => text !== null)
    .map((text) => text.replace(COMMENT_LINE, '').trim())
}
