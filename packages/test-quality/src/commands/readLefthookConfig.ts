import { isAbsolute, join, relative, resolve } from 'node:path'

import type { CommandIo } from '@/commands/CommandIo.js'
import { mergeLefthookConfig } from '@/inventory/mergeLefthookConfig.js'
import { parseLefthookFile } from '@/inventory/parseLefthookFile.js'
import { LEFTHOOK_CONFIG_NAMES } from '@/model/LEFTHOOK_CONFIG_NAMES.js'
import { LEFTHOOK_LOCAL_NAMES } from '@/model/LEFTHOOK_LOCAL_NAMES.js'
import type { LefthookConfig } from '@/model/LefthookConfig.js'

/**
 * The project's lefthook config with the local files it `extends` laid over it,
 * at any depth. A remote config, a glob, a path outside the project, a missing
 * file and the developer's own `lefthook-local` are named in `unread`: a hook
 * that seems absent may be there.
 */
export const readLefthookConfig = (io: CommandIo): LefthookConfig => {
  const read = (path: string): string | undefined =>
    io.readText(join(io.root, path))
  const unread = LEFTHOOK_LOCAL_NAMES.filter((name) => read(name) !== undefined)
  const main = LEFTHOOK_CONFIG_NAMES.find((name) => read(name) !== undefined)
  if (main === undefined) return { config: {}, unread }
  const seen = new Set([main])
  const withExtends = (
    config: Record<string, unknown>,
  ): Record<string, unknown> => {
    if (config['remotes'] ?? config['remote']) unread.push('a remote config')
    // lefthook reads a list only, and every path from the repository root.
    const extended = Array.isArray(config['extends']) ? config['extends'] : []
    let over: Record<string, unknown> = {}
    for (const entry of extended) {
      const file = relative(io.root, resolve(io.root, String(entry)))
      if (seen.has(file)) continue
      seen.add(file)
      const outside = file.startsWith('..') || isAbsolute(file)
      const text = outside ? undefined : read(file)
      if (text === undefined) unread.push(`extends ${String(entry)}`)
      else
        over = mergeLefthookConfig(
          over,
          withExtends(parseLefthookFile(file, text)),
        )
    }
    return mergeLefthookConfig(config, over)
  }
  return {
    config: withExtends(parseLefthookFile(main, read(main) ?? '')),
    unread,
  }
}
