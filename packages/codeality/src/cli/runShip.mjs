import { join } from 'node:path'

import { runGit } from '../git/runGit.mjs'
import { acquireLock } from '../ship/acquireLock.mjs'
import { publishPending } from '../ship/publishPending.mjs'
import { parseShipArgs } from './parseShipArgs.mjs'

const QUEUE_SECONDS = 2400

/**
 * `codeality ship`: publishes every pending commit in one push, one process
 * at a time per clone. Two pushes close together cancel each other's deploy
 * on many hosts; here the second one waits, finds its commits published by
 * the first and only confirms them. Returns the exit code: 0 published (and
 * live, with `--live`), 1 not, 2 invalid invocation.
 */
export async function runShip(argv, io = {}) {
  const err = io.stderr ?? process.stderr
  const env = io.env ?? process.env
  const cwd = io.cwd ?? process.cwd()
  const say = (text) => err.write(`[ship] ${text}\n`)
  const parsed = parseShipArgs(argv)
  if (parsed.error) {
    say(parsed.error)
    return 2
  }
  let release = null
  try {
    const { stdout } = await runGit(
      [
        'rev-parse',
        '--path-format=absolute',
        '--show-toplevel',
        '--git-common-dir',
      ],
      { cwd },
    )
    const [root, commonDir] = stdout.trim().split('\n')
    const lock = join(commonDir, 'codeality-ship.lock')
    release = await acquireLock(lock, 0)
    if (!release) {
      say(
        `another publish is running; waiting for it (${QUEUE_SECONDS / 60} min at most)`,
      )
      release = await acquireLock(lock, QUEUE_SECONDS)
      if (!release) throw new Error('the publish ahead never finished')
    }
    await publishPending({
      root,
      commonDir,
      live: parsed.options.live,
      env,
      say,
    })
    return 0
  } catch (error) {
    say(error.message.trim())
    return 1
  } finally {
    await release?.()
  }
}
