import { describe, expect, it } from 'vitest'

import { parseBloat } from '@/adapters/supabase/parseBloat.js'
import { parseIndexStats } from '@/adapters/supabase/parseIndexStats.js'

const row = (
  name: string,
  scans: string,
  unused: boolean,
): Record<string, unknown> => ({
  name,
  table: 'public.a',
  columns: 'x',
  size: '8 kB',
  percent_used: '0%',
  index_scans: scans,
  seq_scans: '4',
  unused,
})

describe('parseIndexStats', () => {
  const unique = new Set(['public.one_owner'])
  it('reports unused indexes but never the ones that enforce a key', () => {
    const stdout = JSON.stringify({
      rows: [
        row('public.a_idx', '0', true),
        row('public.a_pkey', '0', true),
        row('public.users_email_key', '0', true),
        row('public.one_owner', '0', true),
        row('public.b_idx', '25711', false),
      ],
    })
    expect(
      parseIndexStats(stdout, unique, []).map((f) => [
        f.code,
        f.subject,
        f.severity,
      ]),
    ).toEqual([['BDB601', 'public.a_idx', 'error']])
    expect(
      parseIndexStats(stdout, unique, [{ code: 'BDB601', reason: 'test' }]),
    ).toEqual([])
  })
})

describe('parseBloat', () => {
  it('reports rows over the threshold', () => {
    const stdout = JSON.stringify({
      rows: [
        { type: 'table', name: 'public.plans', bloat: '3.8', waste: '200 kB' },
        { type: 'table', name: 'public.big', bloat: '7.1', waste: '3 MB' },
      ],
    })
    expect(
      parseBloat(stdout, 5, []).map((f) => [f.code, f.subject, f.message]),
    ).toEqual([['BDB602', 'public.big', 'bloat factor 7.1, 3 MB wasted']])
    expect(parseBloat(stdout, 5, [{ code: 'BDB602', reason: 'test' }])).toEqual(
      [],
    )
  })
})
