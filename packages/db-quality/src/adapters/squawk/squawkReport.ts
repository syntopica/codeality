import type { CommandRunner } from '@/tools/CommandRunner.js'
import { ToolMissingError } from '@/tools/ToolMissingError.js'

/**
 * squawk's JSON report for the given arguments and files. It exits 1 both for
 * violations and for its own errors (a file that is not UTF-8, a mistake in
 * `.squawk.toml`), and only the errors leave stdout empty: a clean run prints
 * `[]`. Reading empty output as clean let one bad file hide every violation.
 */
export const squawkReport = (
  runner: CommandRunner,
  cwd: string,
  options: string[],
  paths: string[],
): string => {
  const result = runner(
    'squawk',
    ['--reporter', 'json', ...options, ...paths],
    {
      cwd,
    },
  )
  if (result.missing)
    throw new ToolMissingError('squawk', 'add squawk-cli as a devDependency')
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(
      `squawk exited ${String(result.status)}: ${result.stderr.trim()}`,
    )
  }
  if (result.stdout.trim()) return result.stdout
  if (paths.length === 0) return '[]'
  throw new Error(
    `squawk exited ${String(result.status)} without a report: ${result.stderr.trim()}`,
  )
}
