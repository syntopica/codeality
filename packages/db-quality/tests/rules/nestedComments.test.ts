import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { permissivePolicy } from '@/rules/permissivePolicy.js'
import { readMigrationSet } from '@/sql/readMigrationSet.js'

describe('nested block comments in a migration', () => {
  it('reports the policy after the comment, not the one inside it', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'm'))
    writeFileSync(
      join(root, 'm/1.sql'),
      "/* off for now\n/* old rule */\ncreate policy q on t using (true);\ndon't bring it back */\ncreate policy r on u for select using (true);",
    )
    expect(
      permissivePolicy
        .run(readMigrationSet(root, 'm'))
        .map(({ line, subject }) => `${String(line)} ${subject}`),
    ).toEqual(['5 public.u'])
  })
})
