import { flattenLefthookJobs } from './flattenLefthookJobs.mjs'
import { isNeverRun } from './isNeverRun.mjs'
import { isPlainObject } from './isPlainObject.mjs'
import { readLefthookConfig } from './readLefthookConfig.mjs'
import { readLefthookScripts } from './readLefthookScripts.mjs'

/**
 * The commands lefthook runs per hook, from the config file it loads and the
 * local files that one extends: each `commands.<name>.run` and `jobs[].run`,
 * nested groups included, then the text of each script file. A hook, command or job lefthook never runs on a
 * plain commit or push (`skip: true`, `only: merge`) is left out. Null when
 * the repository has no lefthook config.
 */
export async function readLefthookCommands(repoRoot) {
  const lefthook = await readLefthookConfig(repoRoot)
  if (!lefthook) return null
  const result = {}
  for (const [hook, body] of Object.entries(lefthook.config)) {
    if (!isPlainObject(body) || isNeverRun(body)) continue
    const runs = [
      ...Object.values(body.commands ?? {})
        .filter((command) => !isNeverRun(command))
        .map((command) => command?.run)
        .filter((run) => typeof run === 'string'),
      ...flattenLefthookJobs(body.jobs),
      ...(await readLefthookScripts(repoRoot, hook, lefthook.config)),
    ]
    if (runs.length) result[hook] = runs
  }
  return result
}
