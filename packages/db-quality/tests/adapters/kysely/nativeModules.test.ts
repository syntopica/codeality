import { describe, expect, it } from 'vitest'

import type { CompiledMigration } from '@/adapters/kysely/CompiledMigration.js'
import { compileKyselyMigrations } from '@/adapters/kysely/compileKyselyMigrations.js'
import { kyselyTempProject } from '@tests/adapters/kysely/kyselyTempProject.js'

const compiled = async (
  file: string,
  helper: string,
): Promise<CompiledMigration | undefined> => {
  const root = kyselyTempProject({
    'package.json': '{ "type": "module" }\n',
    [`folder/${file}`]: `import { sql } from 'kysely'
import { loadedAt } from '../${helper}'
const now = await Promise.resolve(new Date().toISOString())
export const up = async (db) => {
  await sql\`insert into note values (\${now}, \${loadedAt}, \${import.meta.url.includes('/folder/')})\`.execute(db)
}
`,
    [helper]: 'export const loadedAt = Date.now()\n',
  })
  const [migration] = await compileKyselyMigrations({
    root,
    folder: 'folder',
    export: 'migrations',
    dialects: ['sqlite'],
  })
  return migration
}

describe('a migration that Node loads as a native ES module', () => {
  it.each([
    ['001_a.mjs', 'shared.mjs'],
    ['001_a.js', 'shared.js'],
    ['001_a.ts', 'shared.mjs'],
  ])(
    'is loaded afresh for the second compilation: %s with %s',
    async (file, helper) => {
      const migration = await compiled(file, helper)
      const statement = migration?.dialects.sqlite?.up[0]
      expect(statement?.sql).toBe('insert into note values (?, ?, ?)')
      expect(statement?.generated).toEqual([0, 1])
    },
  )
})
