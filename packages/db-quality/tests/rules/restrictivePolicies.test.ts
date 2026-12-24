import { describe, expect, it } from 'vitest'

import { authUidNotWrapped } from '@/rules/authUidNotWrapped.js'
import { permissivePolicy } from '@/rules/permissivePolicy.js'
import { rlsEnabledNoPolicy } from '@/rules/rlsEnabledNoPolicy.js'
import { findingLines } from '@tests/rules/findingLines.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

const enable = 'alter table t enable row level security'
const narrow = 'create policy r on t as restrictive for update using (true)'

describe('restrictive policies', () => {
  it('does not count one as a policy that lets anybody in', () => {
    expect(findingLines(rlsEnabledNoPolicy, enable, narrow)).toEqual([
      '1 public.t',
    ])
    expect(
      rlsEnabledNoPolicy.run(
        migrationSetFrom({ 'm.sql': `${enable}; ${narrow};` }),
      )[0]?.message,
    ).toContain('only restrictive policies')
    expect(
      findingLines(
        rlsEnabledNoPolicy,
        enable,
        narrow,
        'create policy own on t as permissive using (id = 1)',
      ),
    ).toEqual([])
  })
  it('never calls one open, also after a rename and an alter', () => {
    expect(
      findingLines(
        permissivePolicy,
        narrow,
        'alter policy r on t rename to s',
        'alter policy s on t with check (true)',
      ),
    ).toEqual([])
  })
  it('reads the kind from the header, not from a name or an expression', () => {
    expect(
      findingLines(
        permissivePolicy,
        'create policy "as restrictive" on t using (true)',
        "create policy q on t as permissive using (true) with check (k = 'as restrictive')",
      ),
    ).toEqual(['1 public.t', '2 public.t'])
  })
  it('still asks for wrapped auth calls', () => {
    expect(
      findingLines(
        authUidNotWrapped,
        'create policy r on t as restrictive using (u = auth.uid())',
      ),
    ).toEqual(['1 public.t'])
  })
})
