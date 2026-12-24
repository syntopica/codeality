import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { tableWithoutRls } from '@/rules/tableWithoutRls.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

const read = (name: string): string =>
  readFileSync(
    new URL(`../fixtures/migrations/${name}`, import.meta.url),
    'utf8',
  )

describe('tableWithoutRls', () => {
  it('reports only public tables never enabled in any migration', () => {
    const onlyA = migrationSetFrom({ 'm/a.sql': read('rls_set_a.sql') })
    expect(tableWithoutRls.run(onlyA).map((f) => f.subject)).toEqual([
      'public.Naked',
    ])
    const both = migrationSetFrom({
      'm/a.sql': read('rls_set_a.sql'),
      'm/b.sql': read('rls_set_b.sql'),
    })
    expect(tableWithoutRls.run(both)).toEqual([])
  })

  const found = (...statements: string[]): string[] =>
    tableWithoutRls
      .run(migrationSetFrom({ 'm.sql': `${statements.join(';\n')};` }))
      .map((f) => `${String(f.line)} ${f.subject}`)
  const create = 'create table public.t (id int)'
  const enable = 'alter table public.t enable row level security'
  const disable = 'alter table public.t disable row level security'

  it('reports the statement that disables row level security, unless it is enabled again', () => {
    expect(found(create, enable, disable)).toEqual(['3 public.t'])
    expect(found(create, enable, disable, enable)).toEqual([])
  })
  it('leaves temporary and dropped tables out', () => {
    expect(
      found(
        'create temp table tmp_a (id int)',
        'create global temporary table tmp_b (id int)',
        create,
        'create table u (id int)',
        'drop table if exists public.t, u cascade',
      ),
    ).toEqual([])
  })
  it('follows a table that is renamed or moved to another schema', () => {
    expect(
      found(
        'create table t_new (id int)',
        'alter table t_new rename to t',
        enable,
        'create table hidden (id int)',
        'alter table hidden set schema private',
      ),
    ).toEqual([])
  })
  it('reads enable among several actions', () => {
    expect(
      found(
        create,
        'alter table t add column x numeric(1, 2), enable row level security',
      ),
    ).toEqual([])
  })
  it('asks again for a table that is dropped and created once more', () => {
    expect(found(create, enable, 'drop table t', create)).toEqual([
      '4 public.t',
    ])
  })
})
