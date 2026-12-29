import { taskCalls } from './taskCalls.mjs'

// `pnpm run --no-bail "/^gate:/"`: every script whose name matches.
const PATTERN_REFERENCE =
  /\bpnpm\s+(?:run\s+)?(?:-[\w-]+(?:=\S+)?\s+)*(["']?)\/([^\s"']+)\/\1(?=\s|$)/g

// A local file a script hands the work to instead of chaining the steps
// inline: `node scripts/check-quality.mjs`, `bash scripts/ci.sh`, `./run.sh`.
const RUNNER_FILE =
  /(?:\bnode\s+|\bbash\s+|\bsh\s+|\B)([\w./-]+\.(?:mjs|cjs|js|ts|sh))\b/g

/**
 * Everything reachable from `entries`: the set of script names, and the
 * concatenated text of their commands.
 *
 * `taskCalls` reads the forms: a package manager, `turbo`, `nx`, `run-s`,
 * `run-p`, `npm-run-all` and `concurrently`. Four kinds of reference are followed, because all four are in use across
 * the estate:
 *
 * - another script, which is how half the repositories compose their gates
 *   (`check:ci` calls `check:all` calls `lint`);
 * - a `pnpm run "/<pattern>/"`, which runs every script whose name matches;
 * - a `turbo` or `nx` target, recorded as reached even when the root
 *   defines no script by that name - in a monorepo the task lives in each
 *   workspace's manifest, and requiring it at the root would report every
 *   monorepo as missing the gates it actually runs;
 * - a local runner file named in `runners`, whose text is read as though it
 *   were part of the command. The baseline repo's own `check:quality` is
 *   `node scripts/check-quality.mjs`, a step runner that exists so a failure
 *   names the gate that produced it; without following it into the file, the
 *   reference implementation reports its own gates as uninvoked.
 *
 * Both halves of the return value are needed downstream: a gate can be
 * invoked as a script (`pnpm knip`) or as a bare tool (`depcruise src`).
 */
export function expandScripts(scripts, entries, runners = {}) {
  const names = new Set()
  const commands = []
  const queue = entries.filter((name) => Object.hasOwn(scripts, name))
  const readRunners = new Set()

  const follow = (command) => {
    commands.push(command)

    for (const { task, root, virtual } of taskCalls(
      command,
      Object.keys(scripts),
    )) {
      if (!root || names.has(task)) continue
      if (Object.hasOwn(scripts, task)) queue.push(task)
      else if (virtual) names.add(task)
    }
    for (const [, , pattern] of command.matchAll(PATTERN_REFERENCE)) {
      queue.push(...Object.keys(scripts).filter((n) => n.match(pattern)))
    }
    for (const match of command.matchAll(RUNNER_FILE)) {
      const path = match[1].replace(/^\.\//, '')
      if (readRunners.has(path) || !Object.hasOwn(runners, path)) continue
      readRunners.add(path)
      follow(runners[path])
    }
  }

  while (queue.length) {
    const name = queue.shift()
    if (names.has(name)) continue
    names.add(name)

    const command = scripts[name]
    if (!command) continue
    follow(command)
  }

  return { names, text: commands.join(' && ') }
}
