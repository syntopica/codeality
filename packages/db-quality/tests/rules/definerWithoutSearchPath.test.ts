import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { definerWithoutSearchPath } from '@/rules/definerWithoutSearchPath.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

describe('definerWithoutSearchPath', () => {
  it('flags the definer function that does not pin search_path', () => {
    const set = migrationSetFrom({
      'm.sql': readFileSync(
        new URL('../fixtures/migrations/definer.sql', import.meta.url),
        'utf8',
      ),
    })
    expect(
      definerWithoutSearchPath.run(set).map((f) => [f.line, f.subject]),
    ).toEqual([[2, 'public.unsafe']])
  })

  const lines = (...statements: string[]): number[] =>
    definerWithoutSearchPath
      .run(migrationSetFrom({ 'm.sql': `${statements.join(';\n')};` }))
      .map((f) => f.line)
  const open =
    "create function public.f(a integer, b text default 'x, y') returns int language sql security definer as $$ select 1; $$"

  it.each([
    "alter function public.f(int, text) set search_path = ''",
    "alter function f set search_path to ''",
    'alter function f(a int4, b text) security invoker',
    "create or replace function f(a int, b text) returns int security definer set search_path = '' as $$ select 1 $$ language sql",
    'drop function if exists g(), public.f(integer, text) cascade',
  ])('clears a function that a later migration fixes: %s', (fix) => {
    expect(lines(open)).toEqual([1])
    expect(lines(open, fix)).toEqual([])
  })
  it('keeps another overload open', () => {
    expect(lines(open, 'drop function f(int)')).toEqual([1])
  })
  it('reports the statement that opens a function', () => {
    expect(
      lines(
        'create function f() returns int language sql as $$ select 1 $$',
        'alter function f() security definer',
      ),
    ).toEqual([2])
  })
  it.each([
    'reset search_path',
    'reset all',
    'set search_path to default',
    'set "search_path" = default',
  ])('reports the alter that unpins a function: %s', (opened) => {
    expect(
      lines(
        `${open} set search_path = ''`,
        `alter function f(int, text) ${opened}`,
      ),
    ).toEqual([2])
  })
  it('follows a function to its new name and schema', () => {
    expect(
      lines(
        open,
        'alter function f(int, text) rename to g',
        'alter function g(int, text) set schema private',
        "alter function private.g(int, text) set search_path = ''",
      ),
    ).toEqual([])
  })
  it('reads the options, not the body or a string', () => {
    expect(
      lines(
        "create function f() returns int language sql security definer as $fn1$ select 1; set search_path = ''; $fn1$",
        "create function g() returns text language sql as 'select security definer'",
      ),
    ).toEqual([1])
  })
  it('accepts the quoted setting a database dump writes', () => {
    expect(
      lines(
        'create function "public"."f"() returns int language "sql" security definer set "search_path" to \'\' as $$ select 1 $$',
      ),
    ).toEqual([])
  })
})
