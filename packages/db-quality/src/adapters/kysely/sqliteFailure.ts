import { KYSELY_SQLITE_FILENAME } from '@/adapters/kysely/KYSELY_SQLITE_FILENAME.js'
import { SQLITE_ARGUMENT_BYTES } from '@/adapters/kysely/SQLITE_ARGUMENT_BYTES.js'
import { sqliteFailureReason } from '@/adapters/kysely/sqliteFailureReason.js'
import { sqliteScriptFailureReason } from '@/adapters/kysely/sqliteScriptFailureReason.js'
import { sqliteScriptStatement } from '@/adapters/kysely/sqliteScriptStatement.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'
import { ToolMissingError } from '@/tools/ToolMissingError.js'

// Each statement is an argument, and the shell then says which one it refused.
// A leading space keeps one that starts with a comment from being read as an
// option, and one that starts with `.` from being run as a shell command. A
// large seed does not fit in arguments and goes to the standard input.
/** Runs the statements on the scratch database in `directory` up to the first SQLite refuses; its reason, or undefined when all ran. */
export const sqliteFailure = (
  runner: CommandRunner,
  directory: string,
  statements: string[],
): string | undefined => {
  const options = ['-bail', KYSELY_SQLITE_FILENAME]
  const args = [
    ...options,
    ...statements.map((sql) => `${/^[-.]/.test(sql) ? ' ' : ''}${sql};`),
  ]
  const large = Buffer.byteLength(args.join('')) > SQLITE_ARGUMENT_BYTES
  const result = large
    ? runner('sqlite3', options, {
        cwd: directory,
        input: statements.map(sqliteScriptStatement).join(''),
      })
    : runner('sqlite3', args, { cwd: directory })
  if (result.missing)
    throw new ToolMissingError(
      'sqlite3',
      'install the sqlite3 command line shell',
    )
  if (result.status < 0)
    throw new Error(
      `sqlite3 was not started or did not finish: ${result.stderr.trim() || 'no output'}`,
    )
  if (result.status === 0) return undefined
  return large
    ? sqliteScriptFailureReason(result.stderr, statements)
    : sqliteFailureReason(result.stderr, args)
}
