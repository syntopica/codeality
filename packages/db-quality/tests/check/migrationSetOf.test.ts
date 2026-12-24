import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runCheck } from '@/check/runCheck.js'
import { configFromDocument } from '@/config/configFromDocument.js'
import type { Finding } from '@/model/Finding.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

// squawk itself reports `db/sql/1.sql` for `./db/sql//1.sql`.
const squawk: CommandRunner = () => ({
  status: 1,
  stdout: JSON.stringify([
    {
      file: 'db/sql/1.sql',
      line: 0,
      level: 'Warning',
      message: 'dropping a column may break existing clients',
      rule_name: 'ban-drop-column',
    },
  ]),
  stderr: '',
  missing: false,
})

const checked = (migrations: string, sql: string): Finding[] => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-'))
  mkdirSync(join(root, 'db/sql'), { recursive: true })
  writeFileSync(join(root, 'db/sql/1.sql'), sql)
  const config = configFromDocument({
    schemaVersion: 2,
    supabase: { migrations },
  })
  return runCheck({ root, config, runner: squawk })
}

const first = 'alter table public.t drop column a;\ncreate table public.n ();'
const second = 'alter table public.u drop column b;\ncreate table public.n ();'

describe('the migrations directory', () => {
  it.each(['db/sql/', './db/sql', './db//sql//'])(
    'gives the same findings spelled %s as spelled plainly',
    (spelling) => {
      expect(checked('db/sql', first)).toHaveLength(2)
      expect(checked(spelling, first)).toEqual(checked('db/sql', first))
    },
  )
  it('tells two dropped columns apart when it ends in a slash', () => {
    const fingerprint = (sql: string): string | undefined =>
      checked('db/sql/', sql).find((finding) =>
        finding.code.startsWith('BDB100'),
      )?.fingerprint
    expect(fingerprint(first)).toBeDefined()
    expect(fingerprint(first)).not.toBe(fingerprint(second))
  })
})
