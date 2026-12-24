import { describe, expect, it } from 'vitest'

import { driftProject } from '@tests/adapters/kysely/drift/driftProject.js'

const LIVE = `
export interface Row { id: string; label: string | null }
export interface DB { ev: Row; mood: Row; users: Row }
`
const DATABASE = 'src/Database.ts'
const TYPE_DRIFT = 'BDB330/column-type-drift'
const REMAPPED =
  'type Remap<T> = { [K in keyof T & string as `${K}`]: T[K] }\ntype Row = { id: string; label: string }\n'

describe('declared types without declarations of their own', () => {
  it('compares remapped columns and points at their table', () => {
    const findings = driftProject(LIVE, {
      [DATABASE]: `${REMAPPED}export interface Database {
  ev: Remap<Row>
  mood: { id: string; label: string | null }
  users: { id: string; label: string | null }
}
`,
    })
    expect(findings.map((f) => [f.code, f.subject, f.path, f.line])).toEqual([
      [TYPE_DRIFT, 'ev.label', DATABASE, 4],
    ])
  }, 60_000)

  it('compares Record tables and points at the exported type', () => {
    const findings = driftProject(LIVE, {
      'src/tables.ts': `${REMAPPED}
export type Database = Record<'ev' | 'mood' | 'gone', Remap<Row>> & {
  users: { id: string; label: string | null }
}
`,
      [DATABASE]: "export type { Database } from './tables.js'\n",
    })
    expect(findings.map((f) => [f.code, f.subject, f.path, f.line])).toEqual([
      ['BDB330/table-missing-in-database', 'gone', 'src/tables.ts', 4],
      [TYPE_DRIFT, 'ev.label', 'src/tables.ts', 4],
      [TYPE_DRIFT, 'mood.label', 'src/tables.ts', 4],
    ])
  }, 60_000)

  it('points at the configured module when the exported type is a dependency', () => {
    const findings = driftProject(LIVE, {
      'node_modules/shared/package.json':
        '{ "name": "shared", "types": "index.d.ts" }',
      'node_modules/shared/index.d.ts':
        "export type Database = Record<'ev' | 'mood' | 'users' | 'gone', { id: string; label: string | null }>\n",
      [DATABASE]: "export type { Database } from 'shared'\n",
    })
    expect(findings.map((f) => [f.subject, f.path])).toEqual([
      ['gone', DATABASE],
    ])
  }, 60_000)

  it('still reports every table missing from a Record over string', () => {
    const findings = driftProject(LIVE, {
      [DATABASE]: 'export type Database = Record<string, { id: string }>\n',
    })
    expect(findings.map((f) => f.code)).toEqual(
      Array(3).fill('BDB330/table-missing-in-type'),
    )
  }, 60_000)

  it('finds the check probe when the project has a file named healthcheck.ts', () => {
    const findings = driftProject(LIVE, {
      'src/healthcheck.ts': 'export type Mood = string | null\n',
      [DATABASE]: `import type { Mood } from './healthcheck.js'
type Row = { id: string; label: Mood }
export interface Database { ev: Row; mood: Row; users: { id: number; label: Mood } }
`,
    })
    expect(findings.map((f) => [f.code, f.subject])).toEqual([
      [TYPE_DRIFT, 'users.id'],
    ])
  }, 60_000)
})
