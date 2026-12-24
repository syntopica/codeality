import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runPostgrestRules } from '@/postgrest/runPostgrestRules.js'

const knowledge = new Map([
  ['public.jobs', [{ name: 'jobs_pkey', columns: ['id'], unique: true }]],
])
const codesOf = (body: string): string[] => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-proven-'))
  mkdirSync(join(root, 'src'))
  writeFileSync(
    join(root, 'src/a.ts'),
    `declare const db: any, xs: string[], x: string\nexport const run = async () => {\n${body}\n}\n`,
  )
  return runPostgrestRules(root, ['src'], knowledge, []).map((f) => f.code)
}

describe('a query built over several statements', () => {
  it('is bounded by a limit, a range or a unique key added later', () => {
    const start = "let q = db.from('jobs').select('id', { count: 'exact' })\n"
    expect(
      codesOf(`${start} if (x) q = q.eq('id', x); q = q.limit(10)`),
    ).toEqual([])
    expect(codesOf(`${start} return q.order('id').range(0, 9)`)).toEqual([])
    expect(
      codesOf("let q\n q = db.from('jobs').select('id')\n q = q.eq('id', x)"),
    ).toEqual([])
  })
  it('is reported when nothing bounds it, or another variable is', () => {
    const start = "const q = db.from('jobs').select('id')\n"
    expect(codesOf(`${start} return q.order('id')`)).toEqual(['BDB802'])
    expect(codesOf(`${start} other.limit(5)`)).toEqual(['BDB802'])
  })
})

describe('BDB801 on a count query', () => {
  it('accepts a star that returns no rows', () => {
    expect(
      codesOf(
        "await db.from('jobs').select('*', { count: 'exact', head: true })",
      ),
    ).toEqual([])
    expect(codesOf("await db.from('jobs').select('*').limit(1)")).toEqual([
      'BDB801',
    ])
  })
})

describe('a table of another schema', () => {
  it('is not judged with what the migrations say of public', () => {
    expect(
      codesOf("await db.schema('internal').from('jobs').select('id')"),
    ).toEqual([])
    expect(codesOf("await db.schema(x).from('jobs').select('id')")).toEqual([])
    expect(
      codesOf("await db.schema('public').from('jobs').select('id')"),
    ).toEqual(['BDB802'])
  })
})

describe('BDB804 in a loop', () => {
  it.each([
    "return xs.map((v) => Buffer.from('salt') + v)",
    "for (const v of xs) void [v, Array.from('abc'), Uint8Array.from('1')]",
    "for (const r of (await db.from('t').select('id').limit(5)).data) void r",
    "for (let r = await db.from('t').select('id').limit(5); x; ) void r",
  ])('is not reported for %s', (body) => {
    expect(codesOf(body)).toEqual([])
  })
  it.each([
    "for (const v of xs) await db.from('t').select('id').eq('id', v)",
    "for (let i = 0; await db.from('t').select('id'); i++) void i",
  ])('is reported for %s', (body) => {
    expect(codesOf(body)).toEqual(['BDB804'])
  })
})
