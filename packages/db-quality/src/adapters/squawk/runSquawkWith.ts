import { parseSquawkReport } from '@/adapters/squawk/parseSquawkReport.js'
import { ROBUST_STATEMENTS } from '@/adapters/squawk/ROBUST_STATEMENTS.js'
import { squawkReport } from '@/adapters/squawk/squawkReport.js'
import type { SquawkRun } from '@/adapters/squawk/SquawkRun.js'
import type { Finding } from '@/model/Finding.js'
import type { MigrationFile } from '@/sql/MigrationFile.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

/**
 * squawk over the migration set from `cwd`, with the run's excludes. The
 * migrations run inside one transaction, and squawk has to be told: otherwise
 * it reports a constraint on a table the same file creates, which nobody can
 * be waiting for, and misses `CONCURRENTLY`, which PostgreSQL refuses there.
 * That option also silences `prefer-robust-stmts`, so a profile that keeps the
 * rule gets it from a second run without the option.
 */
export const runSquawkWith = (
  runner: CommandRunner,
  cwd: string,
  set: MigrationFile[],
  run: SquawkRun,
): Finding[] => {
  const paths = set.map((file) => file.path)
  const options = ['--exclude', run.excludes.join(',')]
  const findingsOf = (extra: string[]): Finding[] =>
    parseSquawkReport(
      squawkReport(runner, cwd, [...extra, ...options], paths),
      set,
      run.disabled,
    )
  const findings = findingsOf(['--assume-in-transaction'])
  if (run.excludes.includes(ROBUST_STATEMENTS)) return findings
  return [
    ...findings.filter((finding) => finding.subject !== ROBUST_STATEMENTS),
    ...findingsOf([]).filter(
      (finding) => finding.subject === ROBUST_STATEMENTS,
    ),
  ]
}
