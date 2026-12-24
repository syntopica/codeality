import { describe, expect, it } from 'vitest'

import { findingsFor } from '@tests/postgrest/findingsFor.js'

const sql = `create table tokens (id uuid primary key, org_id int, archived boolean, kind text);
create index on tokens (org_id, kind);
create table other (id uuid primary key, archived boolean);
create index on other (archived);`
const start = "let q = db.from('tokens').select('id').limit(10)\n"

describe('a limit on an embedded table', () => {
  it.each([
    ".limit(5, { referencedTable: 'orders' })",
    ".range(0, 9, { foreignTable: 'orders' })",
  ])('does not bound the parent query: %s', (limit) => {
    const read = `await db.from('tokens').select('id, orders(id)', { count: 'exact' })${limit}`
    expect(findingsFor(sql, read)).toEqual(['BDB802 tokens', 'BDB805 tokens'])
    expect(findingsFor(sql, `${read}.limit(5)`)).toEqual([])
  })
  it('stays a bound when the option may be unset', () => {
    const read = "await db.from('tokens').select('id').limit(5"
    expect(findingsFor(sql, `${read}, x)`)).toEqual([])
    expect(findingsFor(sql, `${read}, { referencedTable: x })`)).toEqual([])
    expect(findingsFor(sql, `${read}, { foreignTable: undefined })`)).toEqual(
      [],
    )
  })
})

describe('BDB803 on a filter added later', () => {
  it.each([
    "if (x) q = q.eq('archived', x)\n await q",
    "q = x ? q.eq('archived', x) : q\n await q",
    "return q.eq('archived', x)",
  ])('reports it: %s', (rest) => {
    expect(findingsFor(sql, start + rest)).toEqual(['BDB803 tokens.archived'])
  })
  it('counts an equality only where it always applies', () => {
    expect(
      findingsFor(
        sql,
        `${start} if (x) q = q.eq('org_id', x)\n q = q.eq('kind', x)`,
      ),
    ).toEqual(['BDB803 tokens.kind'])
    expect(
      findingsFor(
        sql,
        `${start} if (x) { q = q.eq('org_id', x); q = q.eq('kind', x) }`,
      ),
    ).toEqual([])
    expect(
      findingsFor(
        sql,
        `if (x) { ${start} q = q.eq('kind', x); q = q.eq('org_id', x) }`,
      ),
    ).toEqual([])
  })
  it.each([
    "q = db.from('other').select('id').limit(1)\n q = q.eq('archived', x)",
    "xs.map((q) => q.eq('archived', x))",
    "xs.map(({ q }) => q.eq('archived', x))",
    "for (const q of xs) q.eq('archived', x)",
    "q = narrowed(q)\n q = q.eq('archived', x)",
  ])('is silent when the variable may hold another query: %s', (rest) => {
    expect(findingsFor(sql, start + rest)).toEqual([])
  })
})

describe('a query started from a bare from()', () => {
  const table = "const t = db.from('tokens')\n"
  it('is read like a chain written in one piece', () => {
    expect(
      findingsFor(sql, `${table} await t.select('*').eq('archived', true)`),
    ).toEqual(['BDB801 tokens', 'BDB802 tokens', 'BDB803 tokens.archived'])
  })
  it('is judged apart from the others on the same variable', () => {
    expect(
      findingsFor(
        sql,
        `${table} await t.select('id').limit(1)\n await t.select('kind')`,
      ),
    ).toEqual(['BDB802 tokens'])
  })
  it('is bounded by its own later statements', () => {
    expect(
      findingsFor(
        sql,
        "let q = db.from('tokens')\n q = q.select('id')\n q = q.limit(10)",
      ),
    ).toEqual([])
    expect(
      findingsFor(sql, `${table} const q = t.select('id')\n await q.limit(5)`),
    ).toEqual([])
  })
  it('is no read when it writes', () => {
    expect(findingsFor(sql, `${table} await t.insert({}).select('*')`)).toEqual(
      [],
    )
  })
  it('gives one finding per filter when each branch starts its own', () => {
    expect(
      findingsFor(
        sql,
        "let q = db.from('tokens')\n if (x) q = q.select('id').eq('archived', x).limit(1)\n else q = q.select('id').limit(2)",
      ),
    ).toEqual(['BDB803 tokens.archived'])
  })
  it('is reported once in a loop', () => {
    expect(
      findingsFor(
        sql,
        "for (const v of xs) { const t = db.from('tokens'); await t.select('id').eq('id', v) }",
      ),
    ).toEqual(['BDB804 tokens'])
    expect(
      findingsFor(
        sql,
        `${table} for (const v of xs) await t.select('id').eq('id', v)`,
      ),
    ).toEqual(['BDB804 tokens'])
  })
  it('is left alone when the variable may hold another table', () => {
    expect(
      findingsFor(
        sql,
        `let t = db.from('tokens')\n t = db.from('other')\n await t.select('*')`,
      ),
    ).toEqual([])
  })
})
