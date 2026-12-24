import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { indexedColumns } from '@/rules/indexedColumns.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

const sql = readFileSync(
  new URL('../fixtures/migrations/indexes.sql', import.meta.url),
  'utf8',
)

describe('indexedColumns', () => {
  const knowledge = indexedColumns(migrationSetFrom({ 'm/a.sql': sql }))
  it('collects inline keys, table constraints, create index and alter table', () => {
    const orders = knowledge.get('public.orders')
    expect([...(orders?.indexed ?? [])].sort()).toEqual([
      'created_at',
      'email',
      'id',
      'organization_id',
    ])
    expect([...(orders?.unique ?? [])].sort()).toEqual(['email', 'id'])
  })
  it('ignores expression indexes and records gin indexes by their column', () => {
    const notes = knowledge.get('public.notes')
    expect([...(notes?.indexed ?? [])].sort()).toEqual(['body', 'id'])
    expect([...(notes?.unique ?? [])].sort()).toEqual(['body', 'id'])
  })
  it('lower-cases quoted identifiers', () => {
    const quoted = knowledge.get('public.quoted')
    expect([...(quoted?.indexed ?? [])].sort()).toEqual(['id', 'ownerid'])
  })
  it('knows a created table with no index at all', () => {
    const set = migrationSetFrom({
      'm/b.sql': 'create table public.bare (a int);',
    })
    expect(indexedColumns(set).get('public.bare')).toEqual({
      indexed: new Set(),
      unique: new Set(),
    })
  })

  const columnsOf = (
    ...statements: string[]
  ): { indexed: string[]; unique: string[] } | undefined => {
    const found = indexedColumns(
      migrationSetFrom({ 'm/t.sql': `${statements.join(';\n')};` }),
    ).get('public.t')
    return (
      found && {
        indexed: [...found.indexed].sort(),
        unique: [...found.unique].sort(),
      }
    )
  }
  it('counts the first column of a composite key as indexed, not as unique', () => {
    expect(
      columnsOf(
        'create table t (org_id uuid, slug text, primary key (org_id, slug))',
        'create unique index on t (slug, org_id)',
      ),
    ).toEqual({ indexed: ['org_id', 'slug'], unique: [] })
  })
  it('reads inline keys after types, defaults and checks with commas or parentheses', () => {
    expect(
      columnsOf(
        "create table t (code numeric(10, 2) primary key, a text default 'x, y' unique, b uuid default f(1, g(2)) constraint b_key unique, c text check (c in ('unique', ')')))",
      ),
    ).toEqual({ indexed: ['a', 'b', 'code'], unique: ['a', 'b', 'code'] })
  })
  it('reads the keys alter table adds with a column or in a second action', () => {
    expect(
      columnsOf(
        'create table t (a int, b int)',
        'alter table t add column slug text unique, add constraint x unique (a), add constraint y unique nulls not distinct (b)',
      ),
    ).toEqual({ indexed: ['a', 'b', 'slug'], unique: ['a', 'b', 'slug'] })
  })
  it('forgets an index, key or column that a later migration drops', () => {
    expect(
      columnsOf(
        'create table t (id int primary key, a int unique, b int, c int, d int)',
        'create index t_b on t (b)',
        'create index on t (c)',
        'create index t_d on t (d)',
        'alter index t_b rename to by_b',
        'drop index concurrently if exists public.by_b, t_c_idx',
        'alter table t drop constraint t_a_key, drop column d',
      ),
    ).toEqual({ indexed: ['id'], unique: ['id'] })
  })
  it('follows a renamed column and a renamed table', () => {
    expect(
      columnsOf(
        'create table old (a int unique)',
        'alter table old rename column a to b',
        'alter table old rename to t',
      ),
    ).toEqual({ indexed: ['b'], unique: ['b'] })
  })
  it('reads the quoted index method a database dump writes', () => {
    expect(
      columnsOf(
        'create index "t_a" on "public"."t" using "btree" ("a" desc, lower(b))',
      ),
    ).toEqual({ indexed: ['a'], unique: [] })
  })
})
