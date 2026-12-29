import { matchingScripts } from './matchingScripts.mjs'
import { nxTasks } from './nxTasks.mjs'
import { turboTasks } from './turboTasks.mjs'

// What may stand before a runner for it to be the command that runs, so that
// `pnpm add -D turbo typescript` is not read as a task.
const LAUNCHER =
  /^(?:npx|npm|pnpm|yarn|bun|bunx|exec|dlx|x|time|env|cross-env|then|do|else|if|-|--|run:|-s|--silent|[A-Za-z_]\w*=\S*)$/

/**
 * The calls of a task runner at `start`: `turbo` and `nx` tasks (`members`, and
 * `virtual` since the root need not define them), or the root scripts `run-s`,
 * `run-p`, `npm-run-all` and `concurrently` name.
 */
export function runnerCalls(words, start, scriptNames) {
  const runner = words[start]
  if (!words.slice(0, start).every((word) => LAUNCHER.test(word))) return []
  const rest = words.slice(start + 1)
  if (runner === 'turbo' || runner === 'nx') {
    const tasks = runner === 'turbo' ? turboTasks(rest) : nxTasks(rest)
    return tasks.map((task) => ({
      task,
      root: true,
      members: true,
      virtual: true,
    }))
  }
  let globs
  if (/^(?:run-s|run-p|npm-run-all2?)$/.test(runner)) {
    const end = rest.indexOf('--')
    globs = rest.slice(0, end < 0 ? undefined : end)
  } else if (runner === 'concurrently') {
    globs = rest.flatMap(
      (word) => /^(?:npm|pnpm|yarn|bun):(.+)$/.exec(word)?.[1] ?? [],
    )
  } else return []
  return globs
    .flatMap((glob) => matchingScripts(glob, scriptNames))
    .map((task) => ({ task, root: true, members: false }))
}
