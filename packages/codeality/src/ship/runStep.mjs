import { spawn } from 'node:child_process'
import { once } from 'node:events'

/**
 * Runs a command whose output the person watches (an install, a push with
 * its hooks). Its stdout goes to our stderr. Rejects when it fails.
 */
export async function runStep(command, args, options) {
  const child = spawn(command, args, { ...options, stdio: ['ignore', 2, 2] })
  const [code, signal] = await once(child, 'close')
  if (code !== 0) {
    throw new Error(
      `${[command, ...args].join(' ')} failed (${signal ?? code})`,
    )
  }
}
