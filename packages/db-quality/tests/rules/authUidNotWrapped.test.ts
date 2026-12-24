import { describe, expect, it } from 'vitest'

import { authUidNotWrapped } from '@/rules/authUidNotWrapped.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

describe('authUidNotWrapped', () => {
  it('flags a bare auth.uid() in a policy and accepts the wrapped form', () => {
    const set = migrationSetFrom({
      'm.sql': [
        'create policy "a" on public.t for select using (user_id = auth.uid());',
        'create policy "b" on public.t for select using (user_id = (select auth.uid()));',
        "create policy \"c\" on public.t for select using ((select auth.jwt()) ->> 'role' = 'admin');",
        "create policy \"d\" on public.t for select using (auth.jwt() ->> 'role' = 'admin');",
        'create function public.f() returns uuid as $$ select auth.uid() $$ language sql;',
      ].join('\n'),
    })
    expect(authUidNotWrapped.run(set).map((f) => f.line)).toEqual([1, 4])
  })

  const lines = (files: Record<string, string>): string[] =>
    authUidNotWrapped
      .run(migrationSetFrom(files))
      .map((f) => `${f.path}:${String(f.line)}`)
  const bare = 'create policy p on public.t for select using (u = auth.uid());'

  it('ignores a create whose clause a later alter wrapped', () => {
    expect(
      lines({
        'a.sql': bare,
        'b.sql': 'alter policy p on public.t using (u = (select auth.uid()));',
      }),
    ).toEqual([])
  })
  it('keeps the create when only USING was replaced and WITH CHECK is bare', () => {
    expect(
      lines({
        'a.sql':
          'create policy p on public.t for all using (u = auth.uid()) with check (u = auth.uid());',
        'b.sql': 'alter policy p on public.t using (u = (select auth.uid()));',
      }),
    ).toEqual(['a.sql:1'])
  })
  it('reports the alter that introduced a bare expression', () => {
    expect(
      lines({
        'a.sql': 'create policy p on public.t for select using (true);',
        'b.sql': 'alter policy p on public.t with check (u = auth.uid());',
      }),
    ).toEqual(['b.sql:1'])
  })
  it('stops reporting a dropped policy, with if exists and quotes', () => {
    expect(
      lines({
        'a.sql':
          'create policy "P" on "public"."t" for select using (u = auth.uid());',
        'b.sql': 'drop policy if exists "P" on public.t;',
      }),
    ).toEqual([])
  })
  it('follows a rename and an alter under the new name', () => {
    expect(
      lines({
        'a.sql': bare,
        'b.sql': 'alter policy p on public.t rename to "q";',
        'c.sql': 'alter policy q on public.t using (u = (select auth.uid()));',
      }),
    ).toEqual([])
    expect(
      lines({
        'a.sql': bare,
        'b.sql': 'alter policy p on public.t rename to q;',
      }),
    ).toEqual(['a.sql:1'])
  })
  it('keeps same-named policies on different tables apart', () => {
    expect(
      lines({
        'a.sql': bare,
        'b.sql':
          'alter policy p on public.other using (u = (select auth.uid()));',
      }),
    ).toEqual(['a.sql:1'])
  })

  it('reads the quoted form a database dump writes', () => {
    expect(
      lines({
        'a.sql': 'create policy p on t using (("auth"."uid"() = "id"));',
        'b.sql':
          'create policy q on t using ((( SELECT "auth"."uid"() AS "uid") = "id"));',
      }),
    ).toEqual(['a.sql:1'])
  })
  it('accepts a wrapped call written across several lines', () => {
    expect(
      lines({
        'a.sql': 'create policy p on t using ((\n  select auth.uid()\n) = id);',
      }),
    ).toEqual([])
  })
})
