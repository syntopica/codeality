import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runCheck } from '@/check/runCheck.js'
import { configFromDocument } from '@/config/configFromDocument.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

const runner: CommandRunner = (command, args) => {
  if (command === 'sqlite3' && args.at(-1) === 'PRAGMA integrity_check') {
    return {
      status: 0,
      stdout: '[{"integrity_check":"ok"}]',
      stderr: '',
      missing: false,
    }
  }
  if (command === 'prisma-lint') {
    return {
      status: 1,
      stdout: '',
      stderr:
        '{"violations":[{"ruleName":"require-field-index","message":"Field \\"a\\" must have an index.","fileName":"prisma/schema.prisma","location":{"startLine":2}}]}',
      missing: false,
    }
  }
  return { status: 0, stdout: '[]', stderr: '', missing: false }
}

describe('runCheck', () => {
  it('runs every configured adapter and returns the sorted findings', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'supabase/migrations'), { recursive: true })
    writeFileSync(
      join(root, 'supabase/migrations/1.sql'),
      'create table public.t (id int);',
    )
    const config = configFromDocument({
      schemaVersion: 1,
      supabase: { migrations: 'supabase/migrations' },
      prisma: { schema: 'prisma/schema.prisma' },
      drizzle: { roots: ['src'] },
      sqlite: { files: ['a.db'] },
    })
    expect(runCheck({ root, config, runner }).map((f) => f.code)).toEqual([
      'BDB200/require-field-index',
      'BDB003',
    ])
  })
  const appliedThroughRun = (appliedThrough: string) => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'm'), { recursive: true })
    writeFileSync(join(root, 'm/1_a.sql'), 'create table public.t (id int);')
    writeFileSync(join(root, 'm/2_b.sql'), 'create table public.u (id int);')
    const calls: string[][] = []
    const spy: CommandRunner = (command, args) => {
      calls.push([command, ...args])
      return { status: 0, stdout: '[]', stderr: '', missing: false }
    }
    const config = configFromDocument({
      schemaVersion: 1,
      supabase: { migrations: 'm', appliedThrough },
    })
    return { findings: runCheck({ root, config, runner: spy }), calls }
  }
  it('sends squawk only the migrations after appliedThrough', () => {
    const { findings, calls } = appliedThroughRun('1')
    expect(calls).toHaveLength(1)
    expect(calls[0]?.at(-1)).toBe('m/2_b.sql')
    expect(calls[0]).not.toContain('m/1_a.sql')
    // static rules still see the applied file: both tables lack RLS
    expect(findings.map((f) => f.subject)).toEqual(['public.t', 'public.u'])
  })
  it('does not invoke squawk when nothing is later', () => {
    const { findings, calls } = appliedThroughRun('2')
    expect(calls).toEqual([])
    expect(findings).toHaveLength(2)
  })
  it('does nothing with an empty configuration', () => {
    expect(
      runCheck({
        root: '/nowhere',
        config: configFromDocument({ schemaVersion: 1 }),
        runner,
      }),
    ).toEqual([])
  })
  it('runs the postgrest rules with an empty knowledge map when supabase is not configured', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'src'), { recursive: true })
    writeFileSync(
      join(root, 'src/queries.ts'),
      "declare const supabase: { from: (t: string) => any }\nexport const listAll = () => supabase.from('orders').select('*')\n",
    )
    const config = configFromDocument({
      schemaVersion: 1,
      postgrest: { roots: ['src'] },
    })
    expect(runCheck({ root, config, runner }).map((f) => f.code)).toEqual([
      'BDB801',
    ])
  })
})
