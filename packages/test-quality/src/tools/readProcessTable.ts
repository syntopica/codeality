import { execFileSync } from 'node:child_process'

/**
 * The machine's process table as `pid ppid rss` lines; empty where `ps` is
 * missing (slim images) or does not know the options (BusyBox).
 */
export const readProcessTable = (): string => {
  try {
    return execFileSync('ps', ['-axo', 'pid=,ppid=,rss='], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    })
  } catch {
    return ''
  }
}
