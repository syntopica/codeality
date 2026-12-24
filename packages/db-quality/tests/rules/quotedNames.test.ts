import { describe, expect, it } from 'vitest'

import { fingerprintFinding } from '@/model/fingerprintFinding.js'
import { normalizeSqlText } from '@/model/normalizeSqlText.js'
import { permissivePolicy } from '@/rules/permissivePolicy.js'
import { tableWithoutRls } from '@/rules/tableWithoutRls.js'
import { findingLines } from '@tests/rules/findingLines.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

const open = 'create policy "Public Read" on t for select using (true)'

describe('names that differ only in case', () => {
  it('keeps the open policy when the drop spells another name', () => {
    expect(
      findingLines(
        permissivePolicy,
        open,
        'drop policy if exists "Public read" on t',
        'create policy "Public read" on t for select using (id = 1)',
      ),
    ).toEqual(['1 public.t'])
    expect(
      findingLines(permissivePolicy, open, 'DROP POLICY "Public Read" ON "t"'),
    ).toEqual([])
  })
  it('keeps "Orders" and orders apart, and joins orders, ORDERS and "orders"', () => {
    const table = 'create table "Orders" (id int)'
    const enable = 'alter table "Orders" enable row level security'
    expect(
      findingLines(
        tableWithoutRls,
        table,
        enable,
        'create table orders (id int)',
      ),
    ).toEqual(['3 public.orders'])
    expect(
      findingLines(
        tableWithoutRls,
        'create table ORDERS (id int)',
        'ALTER TABLE "public"."orders" ENABLE ROW LEVEL SECURITY',
      ),
    ).toEqual([])
  })
  it('does not renew the fingerprint of a statement with capitals', () => {
    const [finding] = permissivePolicy.run(
      migrationSetFrom({ 'm.sql': `${open};` }),
    )
    expect(finding?.fingerprint).toBe(
      finding && fingerprintFinding(finding, normalizeSqlText(open)),
    )
  })
})
