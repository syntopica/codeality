import { readProjectFile } from '../config/readProjectFile.mjs'
import { lefthookScriptNames } from './lefthookScriptNames.mjs'
import { lefthookScriptPaths } from './lefthookScriptPaths.mjs'

const COMMENT_LINE = /^\s*#.*$/gm

/**
 * The text of each script file one lefthook hook runs, without comment lines.
 * A file that is missing or cannot be read is left out.
 */
export async function readLefthookScripts(repoRoot, hook, config) {
  const texts = await Promise.all(
    lefthookScriptNames(config[hook])
      .flatMap((name) => lefthookScriptPaths(config, hook, name))
      .map((path) => readProjectFile(repoRoot, path).catch(() => null)),
  )
  return texts
    .filter((text) => text !== null)
    .map((text) => text.replace(COMMENT_LINE, '').trim())
}
