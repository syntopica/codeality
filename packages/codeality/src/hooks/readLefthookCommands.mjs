import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { parse } from 'yaml'

import { flattenLefthookJobs } from './flattenLefthookJobs.mjs'
import { isNeverRun } from './isNeverRun.mjs'

/**
 * The commands lefthook runs per hook, from `lefthook.yml` (or `.yml`/`.yaml`
 * variants): each `commands.<name>.run` and `jobs[].run`, nested groups
 * included. A hook, command or job lefthook never runs on a plain commit or
 * push (`skip: true`, `only: merge`) is left out. Null when the repository
 * has no lefthook config.
 */
export async function readLefthookCommands(repoRoot) {
  for (const name of [
    'lefthook.yml',
    'lefthook.yaml',
    '.lefthook.yml',
    '.lefthook.yaml',
  ]) {
    let text
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      text = await readFile(resolve(repoRoot, name), 'utf8')
    } catch {
      continue
    }
    const config = parse(text) ?? {}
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
  return null
}
