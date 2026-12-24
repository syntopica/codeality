import process from 'node:process'

/**
 * Turns SIGINT and SIGTERM into an ordinary exit with the signal's code. By
 * default they end the process on the spot, and the `finally` that removes a
 * temporary file never runs.
 */
export function exitOnInterrupt() {
  process.once('SIGINT', () => process.exit(130))
  process.once('SIGTERM', () => process.exit(143))
}
