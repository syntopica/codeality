import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { baselineCommand } from '@/commands/baselineCommand.js'
import { spawnRunner } from '@/tools/spawnRunner.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

const relation = (model: string, index: string): string =>
  `model ${model} {\n  id Int @id\n  userId Int\n  user User @relation(fields: [userId], references: [id])\n${index}}\n`
const user = 'model User {\n  id Int @id\n}\n'

const swaps: {
  name: string
  config: object
  file: string
  accepted: string
  swapped: string
}[] = [
  {
    name: 'a Prisma relation of another model',
    config: { prisma: { schema: 'db/schema.prisma' } },
    file: 'db/schema.prisma',
    accepted: user + relation('Post', ''),
    swapped:
      user +
      relation('Post', '  @@index([userId])\n') +
      relation('Comment', ''),
  },
  {
    name: 'a Kysely delete on another table',
    config: { kysely: { roots: ['db'] } },
    file: 'db/a.ts',
    accepted: "await db.deleteFrom('sessions').execute()\n",
    swapped: "await db.deleteFrom('orders').execute()\n",
  },
  {
    name: 'a Drizzle delete on another table',
    config: { drizzle: { roots: ['db'] } },
    file: 'db/a.ts',
    accepted: 'await db.delete(users)\n',
    swapped:
      'await db.delete(users).where(eq(users.id, 1))\nawait db.delete(orders)\n',
  },
]

describe('a baseline whose accepted finding is replaced', () => {
  it.each(swaps)(
    'reports $name as new',
    { timeout: 60_000 },
    ({ config, file, accepted, swapped }) => {
      const root = mkdtempSync(join(tmpdir(), 'dbq-'))
      symlinkSync(
        join(process.cwd(), 'node_modules'),
        join(root, 'node_modules'),
      )
      mkdirSync(join(root, dirname(file)), { recursive: true })
      writeFileSync(
        join(root, 'codeality-db.json'),
        JSON.stringify({ schemaVersion: 2, ...config }),
      )
      const io = commandIoFor(root, spawnRunner)
      writeFileSync(join(root, file), accepted)
      expect(baselineCommand(['create'], io)).toBe(0)
      writeFileSync(join(root, file), `\n\n${accepted}`)
      expect(baselineCommand(['check', '--check-stale'], io)).toBe(0)
      writeFileSync(join(root, file), swapped)
      expect(baselineCommand(['check', '--check-stale'], io)).toBe(1)
      expect(io.out.join('')).toMatch(/1 new, 0 known, 1 resolved/)
    },
  )
})
