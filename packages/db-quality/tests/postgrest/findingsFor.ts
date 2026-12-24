import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { runPostgrestRules } from '@/postgrest/runPostgrestRules.js'
import { indexedColumns } from '@/rules/indexedColumns.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

/** `CODE subject` of every finding on a function with this body, judged with what the migrations say. */
export const findingsFor = (sql: string, body: string): string[] => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-schema-'))
  mkdirSync(join(root, 'src'))
  writeFileSync(
    join(root, 'src/a.ts'),
    `declare const db: any, x: any, xs: any[]\nexport const run = async () => {\n${body}\n}\n`,
  )
  const knowledge = indexedColumns(migrationSetFrom({ 'm/a.sql': sql }))
  const findings = runPostgrestRules(root, ['src'], knowledge, [])
  rmSync(root, { recursive: true })
  return findings.map(({ code, subject }) => `${code} ${subject}`)
}
