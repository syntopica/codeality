import { describe, expect, it } from 'vitest'

import { authUidNotWrapped } from '@/rules/authUidNotWrapped.js'
import { findingLines } from '@tests/rules/findingLines.js'

const findings = (expression: string): string[] =>
  findingLines(authUidNotWrapped, `create policy a on t using (${expression})`)

describe('auth calls inside a select', () => {
  it.each([
    "(select (auth.jwt()->>'org_id')::uuid) = owner",
    '(( SELECT (("auth"."jwt"() ->> \'org_id\'::"text"))::"uuid" AS "uuid") = "owner")',
    '(select has_role(auth.uid()))',
    "(select private.has_role(auth.uid(), 'admin', strict => true))",
    '(select auth.uid() uid) = owner',
    "(select auth.uid() is not null and current_user = 'x')",
    '(select cast(auth.uid() as character varying)) = name',
    "(select coalesce(auth.jwt() -> 'app' ->> 'tier', 'free')::pg_catalog.text) = tier",
    '(select case when auth.uid() is null then false else extract(epoch from now()) > 1 end)',
    'exists (select 1 from m where m.uid = (select auth.uid()))',
    "id = any (array(select unnest(string_to_array(auth.jwt() ->> 'ids', ','))))",
    '(select auth.uid() in (select m.uid from m))',
  ])('accepts %s', (expression) => {
    expect(findings(expression)).toEqual([])
  })
  it.each([
    '(select auth.uid() = owner)',
    '(select "owner" = auth.uid())',
    '(select has_role(auth.uid(), t.org_id))',
    '(select auth.uid() is not distinct from owner)',
    'exists (select 1 from m where m.uid = auth.uid())',
    'owner in (select uid from m where m.uid = (auth.uid()))',
    "(select auth.uid()) = owner or auth.jwt() ->> 'role' = 'admin'",
  ])('reports %s', (expression) => {
    expect(findings(expression)).toEqual(['1 public.t'])
  })
})
