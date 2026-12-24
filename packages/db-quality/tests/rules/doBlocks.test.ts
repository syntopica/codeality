import { describe, expect, it } from 'vitest'

import { authUidNotWrapped } from '@/rules/authUidNotWrapped.js'
import { definerWithoutSearchPath } from '@/rules/definerWithoutSearchPath.js'
import { permissivePolicy } from '@/rules/permissivePolicy.js'
import { rlsEnabledNoPolicy } from '@/rules/rlsEnabledNoPolicy.js'
import { tableWithoutRls } from '@/rules/tableWithoutRls.js'
import { findingLines } from '@tests/rules/findingLines.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

const table = 'create table t (id int, owner uuid)'
const enable = 'alter table t enable row level security'
const open = 'create policy p on t using (true)'
const safe = 'create policy p on t using (id = 1)'
const reported = ['1 public.t']
const swallow = 'exception when duplicate_object then null; end $$'

describe('statements inside a do block', () => {
  it('reports the open policy on its own line', () => {
    expect(
      findingLines(
        permissivePolicy,
        table,
        `do $$ -- it's "guarded"\nbegin\n  ${open};\n${swallow}`,
      ),
    ).toEqual(['4 public.t'])
  })
  it.each([
    `do $do$ begin if not exists (select 1 from pg_policies) then ${open}; end if; end $do$`,
    `do language plpgsql $$ declare n int; begin for n in 1..2 loop perform 1; end loop; ${open}; end $$`,
    `do 'begin if (select ''then'' = ''x'') then null; elsif true then perform 1; else ${open}; end if; end' language plpgsql`,
    `DO $$ <<outer>> BEGIN case when true then ${open}; else null; end case; END $$`,
    `do $$ begin ${safe}; exception when duplicate_object then null; when others then drop policy p on t; ${open}; end $$`,
  ])('finds the policy in %s', (block) => {
    expect(findingLines(permissivePolicy, block)).toEqual(reported)
  })
  it('counts row level security and policies set there', () => {
    const block = `do $$ begin ${enable}; ${safe}; end $$`
    expect(findingLines(tableWithoutRls, table, block)).toEqual([])
    expect(findingLines(rlsEnabledNoPolicy, table, block)).toEqual([])
    expect(
      findingLines(tableWithoutRls, `do $$ begin ${table}; end $$`),
    ).toEqual(reported)
  })
  it('reports calls and definer functions created there', () => {
    expect(
      findingLines(
        authUidNotWrapped,
        'do $$ begin create policy p on t using (owner = auth.uid()); end $$',
      ),
    ).toEqual(reported)
    expect(
      findingLines(
        definerWithoutSearchPath,
        'do $$ begin create function f() returns int language sql security definer as $f$ select 1; $f$; end $$',
      ),
    ).toEqual(['1 public.f'])
  })
  it('does not let a drop or a policy that may not run hide an open policy', () => {
    const branch = (statement: string): string =>
      `do $$ begin if now() > '2020-01-01' then ${statement}; end if; end $$`
    const lines = (...statements: string[]): string[] =>
      findingLines(permissivePolicy, open, ...statements)
    expect(lines(branch('drop policy p on t'))).toEqual(reported)
    expect(lines(branch('drop table t'))).toEqual(reported)
    expect(lines(branch('alter policy p on t using (id = 1)'))).toEqual(
      reported,
    )
    expect(lines(`do $$ begin ${safe}; ${swallow}`)).toEqual(reported)
  })
  it('follows a drop that does run, and a create after a guarded drop', () => {
    expect(
      findingLines(
        permissivePolicy,
        open,
        `do $$ begin drop policy p on t; ${safe}; ${swallow}`,
      ),
    ).toEqual([])
    expect(
      findingLines(
        permissivePolicy,
        open,
        `do $$ begin if true then drop policy p on t; end if; ${safe}; end $$`,
      ),
    ).toEqual([])
  })
  it('leaves function bodies, dynamic SQL and other languages alone', () => {
    expect(
      findingLines(
        permissivePolicy,
        `create function f() returns void language plpgsql as $$ begin ${open}; end $$`,
        `do $$ begin execute '${open}'; end $$`,
        `do $$ ${open}; $$ language plv8`,
      ),
    ).toEqual([])
  })
  it('gives each statement of a block its own fingerprint', () => {
    const run = (sql: string): string[] =>
      permissivePolicy
        .run(migrationSetFrom({ 'm.sql': sql }))
        .map((finding) => finding.fingerprint)
    const inner = 'create policy q on t using (true)'
    const prints = run(`do $$ begin ${open}; ${inner}; end $$;`)
    expect(new Set(prints).size).toBe(2)
    expect(prints).toEqual(run(`${open}; ${inner};`))
  })
})
