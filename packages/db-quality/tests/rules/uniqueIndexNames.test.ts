import { describe, expect, it } from 'vitest'

import { uniqueIndexNames } from '@/rules/uniqueIndexNames.js'
import { migrationSetFrom } from '@tests/rules/migrationSetFrom.js'

describe('uniqueIndexNames', () => {
  it('keeps a partial unique index and one on a table made elsewhere: both enforce a rule', () => {
    const set = migrationSetFrom({
      'm/a.sql': `create table t (id int primary key, org_id int, on_top boolean);
create unique index t_top on t (org_id) where on_top;
create unique index legacy_code on legacy (code);
create index t_org on t (org_id);`,
    })
    expect([...uniqueIndexNames(set)].sort()).toEqual([
      'public.legacy_code',
      'public.t_pkey',
      'public.t_top',
    ])
  })
})
