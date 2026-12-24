import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { permissivePolicy } from '@/rules/permissivePolicy.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

const set = migrationSetFrom({
  'm/permissive.sql': readFileSync(
    new URL('../fixtures/migrations/permissive.sql', import.meta.url),
    'utf8',
  ),
})

describe('permissivePolicy', () => {
  it('flags using (true) and with check (true), not a real predicate', () => {
    const findings = permissivePolicy.run(set)
    expect(findings.map((f) => [f.line, f.subject])).toEqual([
      [1, 'public.profiles'],
      [2, 'public.chat_profiles'],
    ])
    expect(findings[0]).toMatchObject({
      code: 'BDB001',
      severity: 'error',
      path: 'm/permissive.sql',
    })
    expect(findings[0]?.fingerprint).toMatch(/^[0-9a-f]{16}$/)
  })

  const lines = (...statements: string[]): number[] =>
    permissivePolicy
      .run(migrationSetFrom({ 'm.sql': `${statements.join(';\n')};` }))
      .map((f) => f.line)
  const safe = 'create policy p on public.posts for select using (id = 1)'
  const open = 'create policy p on public.posts for select using ((true))'

  it('reports the alter that opens a policy', () => {
    expect(lines(safe, 'alter policy p on public.posts using (true)')).toEqual([
      2,
    ])
  })
  it('stops reporting a policy that was narrowed or dropped, or whose table was', () => {
    expect(lines(open)).toEqual([1])
    expect(lines(open, 'alter policy p on posts using (id = 1)')).toEqual([])
    expect(lines(open, 'drop policy p on posts')).toEqual([])
    expect(lines(open, 'drop table posts')).toEqual([])
  })
  it.each(['política', '"say ""hi"" on it"', 'p$1'])(
    'reads the policy name %s',
    (name) => {
      expect(lines(`create policy ${name} on public.año using (true)`)).toEqual(
        [1],
      )
    },
  )
  it('does not take a predicate that only contains true for an open one', () => {
    expect(lines('create policy p on t using ((true) and (id = 1))')).toEqual(
      [],
    )
  })
})
