import { expect, it } from 'vitest'

import { compileKyselyMigrations } from '@/adapters/kysely/compileKyselyMigrations.js'
import { recordKyselyStep } from '@/baseline/recordKyselyStep.js'
import { configFromDocument } from '@/config/configFromDocument.js'
import { kyselyTempProject } from '@tests/adapters/kysely/kyselyTempProject.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

it('passes the hash file it wrote through the project Prettier', async () => {
  const root = kyselyTempProject({
    'src/migrations.ts': 'export const migrations = {}\n',
  })
  const compiled = JSON.stringify(
    await compileKyselyMigrations({
      root,
      module: 'src/migrations.ts',
      export: 'migrations',
      dialects: ['mysql'],
    }),
  )
  const formatted: (string | undefined)[] = []
  const io = commandIoFor(root, (command, args) => {
    if (command === 'prettier') formatted.push(args.at(-1))
    return { status: 0, stdout: compiled, stderr: '', missing: false }
  })
  const config = configFromDocument({
    schemaVersion: 2,
    kysely: {
      roots: ['src'],
      migrations: { module: 'src/migrations.ts', dialects: ['mysql'] },
    },
  })
  recordKyselyStep(io, config, 'update', [])
  expect(formatted).toEqual(['.codeality-db-kysely.json'])
  recordKyselyStep(io, config, 'check', [])
  expect(formatted).toHaveLength(1)
})
