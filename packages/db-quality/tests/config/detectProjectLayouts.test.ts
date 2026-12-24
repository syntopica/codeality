import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { detectStacks } from '@/config/detectStacks.js'

const project = (files: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-'))
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), content)
  }
  return root
}

const declaring = (schema: string): string =>
  JSON.stringify({ prisma: { schema } })

describe('detectStacks on the layouts the tools accept', () => {
  it.each([
    ['prisma/schema', { 'prisma/schema/user.prisma': '' }],
    [
      'db/models',
      { 'package.json': declaring('./db/models/'), 'db/models/a.prisma': '' },
    ],
    [
      'prisma',
      {
        'package.json': declaring('prisma'),
        'prisma/schema.prisma': '',
        'prisma/models/a.prisma': '',
      },
    ],
    [
      'prisma/schema.prisma',
      { 'package.json': declaring('gone/schema'), 'prisma/schema.prisma': '' },
    ],
    [
      'prisma/schema.prisma',
      { 'prisma/schema.prisma': '', 'prisma/schema/user.prisma': '' },
    ],
  ])('proposes the Prisma schema %s', (schema, files) => {
    expect(detectStacks(project(files)).prisma).toEqual({ schema })
  })

  it('proposes no Prisma schema outside the project or without a .prisma file', () => {
    const outside = project({ 'schema.prisma': '', 'app/package.json': '' })
    writeFileSync(
      join(outside, 'app/package.json'),
      declaring('../schema.prisma'),
    )
    expect(detectStacks(join(outside, 'app')).prisma).toBeUndefined()
    const empty = project({ 'prisma/schema/README.md': '' })
    expect(detectStacks(empty).prisma).toBeUndefined()
  })

  it('reads drizzle.config.json as a Drizzle project', () => {
    const root = project({ 'drizzle.config.json': '{}', 'src/x.ts': '' })
    expect(detectStacks(root).drizzle?.roots).toEqual(['src'])
  })

  it('proposes lib, server and db for the PostgREST rules too', () => {
    const root = project({
      'package.json': '{"dependencies":{"@supabase/supabase-js":"^2"}}',
      'app/page.tsx': '',
      'lib/q.ts': '',
      'server/a.ts': '',
      'db/1.sql': '',
    })
    expect(detectStacks(root).postgrest).toEqual({
      roots: ['app', 'server', 'lib'],
    })
  })
})
