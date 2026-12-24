import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'

import { codegenArguments } from '@/adapters/kysely/drift/codegenArguments.js'
import { codegenWorkspace } from '@/adapters/kysely/drift/codegenWorkspace.js'
import type { FindingsFromLiveDatabaseOptions } from '@/adapters/kysely/drift/FindingsFromLiveDatabaseOptions.js'
import { redactedDbUrl } from '@/adapters/kysely/drift/redactedDbUrl.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'
import { ToolMissingError } from '@/tools/ToolMissingError.js'

// Runs kysely-codegen against the live database and returns the generated
// `db.d.ts` path. The URL travels only through the environment, never argv,
// because it carries a password; kysely-codegen does not echo it, but any
// stderr we surface is redacted of it anyway as a second line of defence.
// npx runs from a private workspace of its own; see codegenWorkspace.
export const runKyselyCodegen = (
  runner: CommandRunner,
  scratch: string,
  {
    dialect,
    dbUrl,
    camelCase,
  }: Pick<FindingsFromLiveDatabaseOptions, 'dialect' | 'dbUrl' | 'camelCase'>,
): string => {
  const outFile = join(scratch, 'db.d.ts')
  const workspace = codegenWorkspace()
  const result = (() => {
    try {
      return runner('npx', codegenArguments(outFile, dialect, camelCase), {
        cwd: workspace,
        env: { CODEALITY_DB_URL: dbUrl },
      })
    } finally {
      rmSync(workspace, { recursive: true, force: true })
    }
  })()
  if (result.missing)
    throw new ToolMissingError('npx', 'install Node.js with npm')

  if (!existsSync(outFile)) {
    const tail = redactedDbUrl(result.stderr.trim(), dbUrl).slice(0, 500)
    throw new Error(
      `kysely-codegen produced no types (exit ${String(result.status)}): ${tail}`,
    )
  }
  return outFile
}
