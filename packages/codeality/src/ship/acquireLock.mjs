import { spawn } from 'node:child_process'
import { once } from 'node:events'

/**
 * Takes an exclusive kernel lock on `path`, waiting up to `seconds`, and
 * resolves to a function that releases it, or to null when the wait ran out.
 * A child process holds the lock for as long as this one keeps its stdin
 * open, so the lock of a killed process never goes stale. Node has no file
 * lock of its own: this uses lockf(1) on macOS and FreeBSD, flock(1) elsewhere,
 * with `-n` for no wait, since the flock of BusyBox has no `-w`.
 */
export async function acquireLock(path, seconds) {
  const hold = ['sh', '-c', 'echo locked; exec cat >/dev/null']
  const [tool, ...args] = ['darwin', 'freebsd'].includes(process.platform)
    ? ['lockf', '-k', '-s', '-t', String(seconds), path, ...hold]
    : ['flock', ...(seconds ? ['-w', String(seconds)] : ['-n']), path, ...hold]
  const holder = spawn(tool, args, { stdio: ['pipe', 'pipe', 'inherit'] })
  const closed = once(holder, 'close')
  const [locked] = await Promise.race([
    once(holder.stdout, 'data'),
    closed.then(() => [null]),
  ]).catch((error) => {
    throw new Error(`cannot take the lock with ${tool}`, {
      cause: error,
    })
  })
  if (locked === null) return null
  return async () => {
    holder.stdin.end()
    await closed
  }
}
