import { describe, expect, it } from 'vitest'

import { definerWithoutSearchPath } from '@/rules/definerWithoutSearchPath.js'
import { rlsEnabledNoPolicy } from '@/rules/rlsEnabledNoPolicy.js'
import { tableWithoutRls } from '@/rules/tableWithoutRls.js'
import { findingLines } from '@tests/rules/findingLines.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

const jobs = 'create table jobs (id int)'
const tables = (...statements: string[]): string[] =>
  findingLines(tableWithoutRls, ...statements)

describe("a migration's own search_path", () => {
  it.each([
    'set search_path = private',
    'SET SESSION "search_path" TO "$user", \'private\', public',
    'set local search_path to private',
    "select pg_catalog.set_config('search_path', 'private, public', false)",
    "set schema 'private'",
  ])('places new tables in its first schema: %s', (setting) => {
    expect(tables(setting, jobs)).toEqual([])
  })
  it.each([
    'set search_path = public, extensions',
    "set search_path = ''",
    'set search_path to default',
    "select pg_catalog.set_config('search_path', '', false)",
    "select set_config('search_path', current_setting('my.path'), false)",
    'create function f() returns int language sql set search_path = private as $$ select 1 $$',
    'alter role app set search_path = private',
  ])('stays at public after %s', (setting) => {
    expect(tables(setting, jobs)).toEqual(['2 public.jobs'])
  })
  it('ends with a reset, with the transaction of a set local, and with the file', () => {
    const set = 'set search_path = private'
    expect(tables(set, 'reset search_path', jobs)).toEqual(['3 public.jobs'])
    expect(
      tables('begin', 'set local search_path = private', 'commit', jobs),
    ).toEqual(['4 public.jobs'])
    expect(
      tableWithoutRls
        .run(migrationSetFrom({ 'a.sql': `${set};`, 'b.sql': `${jobs};` }))
        .map(({ path, subject }) => `${path} ${subject}`),
    ).toEqual(['b.sql public.jobs'])
  })
  it('finds a known table or function through the whole path', () => {
    const set = 'set search_path = private, public'
    expect(
      tables(jobs, set, 'alter table jobs enable row level security'),
    ).toEqual([])
    expect(tables(jobs, set, 'drop table jobs, missing cascade')).toEqual([])
    expect(
      findingLines(
        definerWithoutSearchPath,
        "create function f(a int, b int) returns int language sql security definer as 'select 1'",
        set,
        "alter function f(int, int) set search_path = ''",
      ),
    ).toEqual([])
  })
  it('reads policies and row level security in the same schema', () => {
    expect(
      findingLines(
        rlsEnabledNoPolicy,
        'set search_path = private',
        jobs,
        'alter table jobs enable row level security',
        'create policy p on jobs using (id = 1)',
        'alter table private.jobs enable row level security',
      ),
    ).toEqual([])
  })
})
