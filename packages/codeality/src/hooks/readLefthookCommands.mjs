import { extname } from 'node:path'

import { parse as parseJsonc } from 'jsonc-parser'
import { parse as parseToml } from 'smol-toml'
import { parse } from 'yaml'

import { findLefthookConfig } from './findLefthookConfig.mjs'
import { flattenLefthookJobs } from './flattenLefthookJobs.mjs'
import { isNeverRun } from './isNeverRun.mjs'

const PARSERS = {
  '.json': parseJsonc,
  '.jsonc': parseJsonc,
  '.toml': parseToml,
}

/**
 * The commands lefthook runs per hook, from the config file it loads: each
 * `commands.<name>.run` and `jobs[].run`, nested groups included. A hook, command or job lefthook never runs on a plain commit or
 * push (`skip: true`, `only: merge`) is left out. Null when the repository
 * has no lefthook config.
 */
export async function readLefthookCommands(repoRoot) {
  const found = await findLefthookConfig(repoRoot)
  if (!found) return null
  const parser = PARSERS[extname(found.path)] ?? parse
  const config = parser(found.text) ?? {}
  const result = {}
  for (const [hook, body] of Object.entries(config)) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) continue
    if (isNeverRun(body)) continue
    const runs = [
      ...Object.values(body.commands ?? {})
        .filter((command) => !isNeverRun(command))
        .map((command) => command?.run)
        .filter((run) => typeof run === 'string'),
      ...flattenLefthookJobs(body.jobs),
    ]
    if (runs.length) result[hook] = runs
  }
  return result
}
