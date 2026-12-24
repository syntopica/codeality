import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { rlsEnabledNoPolicy } from '@/rules/rlsEnabledNoPolicy.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

const read = (name: string): string =>
  readFileSync(
    new URL(`../fixtures/migrations/${name}`, import.meta.url),
    'utf8',
  )
const set = migrationSetFrom({
  'm/a.sql': read('rls_set_a.sql'),
  'm/b.sql': read('rls_set_b.sql'),
})

describe('rlsEnabledNoPolicy', () => {
  it('reports the table whose RLS is on with no policy anywhere in the set', () => {
    expect(
      rlsEnabledNoPolicy
        .run(set)
        .map((f) => [f.path, f.line, f.subject, f.severity]),
    ).toEqual([['m/a.sql', 5, 'public.service_only', 'error']])
  })

  const subjects = (sql: string): string[] =>
    rlsEnabledNoPolicy
      .run(migrationSetFrom({ 'm.sql': sql }))
      .map((f) => f.subject)
  const table =
    'create table posts (id int); alter table posts enable row level security;'

  it('reads a policy name that contains " on "', () => {
    expect(
      subjects(
        `${table} create policy "Users can update on their own" on public.posts for select using (id = 1);`,
      ),
    ).toEqual([])
  })
  it('reports a table whose only policy was dropped', () => {
    expect(
      subjects(
        `${table} create policy p on posts using (id = 1); drop policy p on posts;`,
      ),
    ).toEqual(['public.posts'])
  })
})
