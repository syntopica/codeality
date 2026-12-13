import { describe, expect, it } from 'vitest'

import { supabaseSectionFrom } from '@/config/supabaseSectionFrom.js'

describe('supabaseSectionFrom', () => {
  it('accepts migrations alone or with a digits-only appliedThrough', () => {
    expect(supabaseSectionFrom({ migrations: 'm' })).toEqual({
      migrations: 'm',
    })
    expect(
      supabaseSectionFrom({
        migrations: 'm',
        appliedThrough: '20261212130000',
      }),
    ).toEqual({ migrations: 'm', appliedThrough: '20261212130000' })
  })
  it('rejects a non-digit or non-string appliedThrough', () => {
    for (const bad of ['2026-12-12', '', 'abc', 20261212130000, null]) {
      expect(() =>
        supabaseSectionFrom({ migrations: 'm', appliedThrough: bad }),
      ).toThrow(/supabase.appliedThrough must be a migration version/)
    }
  })
})
