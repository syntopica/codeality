import { relative, resolve } from 'node:path'

import { readProjectFile } from '../config/readProjectFile.mjs'
import { findLefthookConfig } from './findLefthookConfig.mjs'
import { isPlainObject } from './isPlainObject.mjs'
import { mergeLefthookConfig } from './mergeLefthookConfig.mjs'
import { parseHookConfig } from './parseHookConfig.mjs'

/**
 * The lefthook config of a repository with the local files it `extends` laid
 * over it, at any depth: `{ path, config, unread }`, or null without one.
 * `unread` names what lefthook adds that is not read here: a remote config, a
 * glob, a path outside the repository, a file that is missing or does not
 * parse. While it is not empty, a hook that seems absent may exist.
 */
export async function readLefthookConfig(repoRoot) {
  const found = await findLefthookConfig(repoRoot)
  if (!found) return null
  const unread = []
  const seen = new Set()
  const withExtends = async (config) => {
    if (config.remotes ?? config.remote) unread.push('a remote config')
    let over = {}
    // lefthook reads a list only, and every path from the repository root.
    for (const path of Array.isArray(config.extends) ? config.extends : []) {
      const file = relative(repoRoot, resolve(repoRoot, String(path)))
      if (seen.has(file)) continue
      seen.add(file)
      try {
        const text = await readProjectFile(repoRoot, file)
        const extended = text === null ? null : parseHookConfig(file, text)
        if (!isPlainObject(extended)) throw new Error('not a config')
        over = mergeLefthookConfig(over, await withExtends(extended))
      } catch {
        unread.push(`extends ${path}`)
      }
    }
    return mergeLefthookConfig(config, over)
  }
  const parsed = parseHookConfig(found.path, found.text)
  return {
    path: found.path,
    config: isPlainObject(parsed) ? await withExtends(parsed) : {},
    unread,
  }
}
