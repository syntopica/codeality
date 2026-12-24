import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runPrismaLint } from '@/adapters/prisma/runPrismaLint.js'
import { spawnRunner } from '@/tools/spawnRunner.js'

const installed = !spawnRunner('prisma-lint', ['--help'], {
  cwd: process.cwd(),
}).missing

const COVERED = `model User {
  id       Int
  tenantId Int
  tenant   Tenant @relation(fields: [tenantId], references: [id])

  @@id([tenantId, id])
}

model Post {
  id       Int    @id
  tenantId Int
  authorId Int
  tenant   Tenant @relation(fields: [tenantId], references: [id])
  author   User   @relation("Author", fields: [tenantId, authorId], references: [tenantId, id])

  @@index(fields: [authorId(sort: Desc), tenantId], map: "x")
  @@index([tenantId])
}

model Seat {
  id     Int  @id
  venue  Int
  number Int
  user   User @relation(fields: [venue, number], references: [tenantId, id])

  @@unique([venue(sort: Desc), number], name: "seat")
}
`
// Each field that must still be reported ends with a comment saying so.
// prisma-lint sorts its report by model name, so the models are in that order.
const MISSING = `model APostTag {
  postId Int
  tagId  Int // missing
  post   Post @relation(fields: [postId], references: [id])
  tag    Tag  @relation(fields: [tagId], references: [id])

  @@id([postId, tagId])
}

model BSecond {
  id       Int  @id
  tenantId Int
  authorId Int // missing
  author   User @relation(fields: [authorId], references: [id])

  @@index([tenantId, authorId])
}

model CLonger {
  id Int  @id
  a  Int
  b  Int // missing
  z  Int
  ab User @relation(fields: [a, b], references: [tenantId, id])

  @@index([a, z, b])
  // @@index([a, b])
}

model DKind {
  id Int  @id
  a  Int
  b  Int // missing
  ab User @relation(fields: [a, b], references: [tenantId, id])

  @@index([a, b], type: Gin)
}

model EBoth {
  id Int  @id
  a  Int
  b  Int // missing
  ab User @relation(fields: [a, b], references: [tenantId, id])
  bo Post @relation(fields: [b], references: [id])

  @@index([a, b])
}
`

describe.skipIf(!installed)('runPrismaLint with the real binary', () => {
  it('reports the relation field without an index', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'prisma'))
    cpSync(
      new URL('../../fixtures/prisma/schema.prisma', import.meta.url),
      join(root, 'prisma/schema.prisma'),
    )
    const findings = runPrismaLint(
      spawnRunner,
      root,
      'prisma/schema.prisma',
      [],
    )
    expect(findings.map((f) => [f.code, f.subject])).toEqual([
      ['BDB200/require-field-index', 'authorId'],
    ])
  })

  it('accepts a relation an @@id or a composite index serves, and still reports the others', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'schema'))
    writeFileSync(join(root, 'schema/covered.prisma'), COVERED)
    writeFileSync(join(root, 'schema/missing.prisma'), MISSING)
    const findings = runPrismaLint(spawnRunner, root, 'schema', [])
    const lines = MISSING.split('\n')
    expect(
      findings.map((f) => [f.path, f.subject, lines[f.line - 1]?.trim()]),
    ).toEqual(
      lines
        .filter((line) => line.endsWith('// missing'))
        .map((line) => [
          'schema/missing.prisma',
          line.trim().split(' ')[0],
          line.trim(),
        ]),
    )
    expect(findings[0]?.message).toBe('Field "tagId" must have an index.')
  })
})
