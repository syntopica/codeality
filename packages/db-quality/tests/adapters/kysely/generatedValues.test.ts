import { createHash } from 'node:crypto'

import { describe, expect, it } from 'vitest'

import { compilationHash } from '@/adapters/kysely/compilationHash.js'
import type { CompiledMigration } from '@/adapters/kysely/CompiledMigration.js'
import { compileKyselyMigrations } from '@/adapters/kysely/compileKyselyMigrations.js'
import { migrationHashes } from '@/adapters/kysely/migrationHashes.js'
import { kyselyTempProject } from '@tests/adapters/kysely/kyselyTempProject.js'

const compiled = async (
  title: string,
  loads = '',
): Promise<CompiledMigration> => {
  const root = kyselyTempProject({
    'folder/a.ts': `import { randomUUID } from 'node:crypto'
import type { Kysely } from 'kysely'
import { loadedAt } from '../shared'
${loads}
export const up = async (db: Kysely<any>) => {
  await db.insertInto('note').values({
    id: randomUUID(),
    title: '${title}',
    created_at: new Date(),
    day: new Date().toISOString().slice(0, 10),
    released: new Date('2026-01-01'),
    loaded_at: loadedAt,
  }).execute()
}
`,
    'shared.ts': 'export const loadedAt = Date.now()\n',
  })
  const [migration] = await compileKyselyMigrations({
    root,
    folder: 'folder',
    export: 'migrations',
    dialects: ['sqlite'],
  })
  if (!migration) throw new Error('not compiled')
  return migration
}

describe('a migration that inserts values generated on each run', () => {
  it('has the same hash on every run, and another one when a written value changes', async () => {
    const first = await compiled('Hello')
    const statement = first.dialects.sqlite?.up[0]
    expect(statement?.generated).toEqual([0, 2, 3, 5])
    expect(statement?.parameters[4]).toBe('2026-01-01T00:00:00.000Z')
    expect(migrationHashes(await compiled('Hello'))).toEqual(
      migrationHashes(first),
    )
    expect(migrationHashes(await compiled('Bye'))).not.toEqual(
      migrationHashes(first),
    )
  })
  it('is compiled once when its modules cannot be loaded twice', async () => {
    const once =
      "if (Reflect.has(globalThis, 'dbqOnce')) throw new Error('twice')\nReflect.set(globalThis, 'dbqOnce', true)"
    const migration = await compiled('Hello', once)
    expect(migration.dialects.sqlite?.up).toHaveLength(1)
    expect(migration.dialects.sqlite?.up[0]?.generated).toBeUndefined()
  })
  it('leaves the clock and the recorded hashes of other migrations alone', async () => {
    const RealDate = Date
    await compiled('Hello')
    expect(Date).toBe(RealDate)
    const up = [{ sql: 'insert into "a" values (?)', parameters: [1] }]
    expect(compilationHash({ up, down: [] })).toBe(
      createHash('sha256')
        .update(JSON.stringify([up, [], undefined]))
        .digest('hex'),
    )
  })
})
