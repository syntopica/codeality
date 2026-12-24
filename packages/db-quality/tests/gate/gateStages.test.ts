import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { configFromDocument } from '@/config/configFromDocument.js'
import { auditStage } from '@/gate/auditStage.js'
import { gateExitCode } from '@/gate/gateExitCode.js'
import { gateStages } from '@/gate/gateStages.js'
import { renderGateReport } from '@/gate/renderGateReport.js'
import { runGate } from '@/gate/runGate.js'
import type { StageResult } from '@/gate/StageResult.js'
import type { CommandRunner } from '@/tools/CommandRunner.js'

const runner: CommandRunner = () => ({
  status: 0,
  stdout: '{"results":[],"rows":[]}',
  stderr: '',
  missing: false,
})

describe('gateStages', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })
  it('uses check without a baseline and baseline-check with one', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    const config = configFromDocument({ schemaVersion: 1 })
    expect(gateStages({ root, config, runner }).map((s) => s.name)).toEqual([
      'check',
      'audit',
      'perf',
    ])
    expect(gateStages({ root, config, runner })[0]?.run()).toEqual([])
    writeFileSync(
      join(root, '.codeality-db-baseline.json'),
      '{"schemaVersion":1,"toolVersion":"0","entries":[]}',
    )
    const stages = gateStages({ root, config, runner })
    expect(stages[0]?.name).toBe('baseline-check')
    expect(stages[0]?.run()).toEqual([])
  })
  it('marks audit not applicable without Supabase or switched off, and runs it when linked', () => {
    vi.stubEnv('SUPABASE_ACCESS_TOKEN', '')
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    const on = configFromDocument({ schemaVersion: 1 })
    expect(gateStages({ root, config: on, runner })[1]?.run()).toBe(
      'not-applicable',
    )
    mkdirSync(join(root, 'supabase/.temp'), { recursive: true })
    writeFileSync(join(root, 'supabase/.temp/project-ref'), 'abc')
    expect(gateStages({ root, config: on, runner })[1]?.run()).toEqual([])
    const off = configFromDocument({
      schemaVersion: 1,
      audit: { inGate: false },
    })
    expect(gateStages({ root, config: off, runner })[1]?.run()).toBe(
      'not-applicable',
    )
  })
  it('never lets an unlinked Supabase project look audited', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'supabase'))
    const config = configFromDocument({ schemaVersion: 2 })
    const results = (): StageResult[] =>
      runGate(gateStages({ root, config, runner }))
    vi.stubEnv('SUPABASE_ACCESS_TOKEN', '')
    expect(results()[1]).toMatchObject({
      status: 'skipped-not-applicable',
      detail: expect.stringContaining('not linked') as string,
    })
    expect(gateExitCode(results())).toBe(0)
    vi.stubEnv('SUPABASE_ACCESS_TOKEN', 'token')
    expect(results()[1]).toMatchObject({
      status: 'failed-to-run',
      detail: expect.stringContaining('supabase link') as string,
    })
    expect(gateExitCode(results())).toBe(3)
  })
  it('appends the perf stage, which names why it skipped without a target', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    const config = configFromDocument({
      schemaVersion: 1,
      perf: { inGate: true },
    })
    const stages = gateStages({ root, config, runner })
    expect(stages[2]?.name).toBe('perf')
    expect(stages[2]?.run()).toEqual({
      skipped: 'no linked project with SUPABASE_DB_PASSWORD',
    })
  })
  it('names the configured checks the linked audit cannot run, and stays passed', () => {
    const root = mkdtempSync(join(tmpdir(), 'dbq-'))
    mkdirSync(join(root, 'supabase/.temp'), { recursive: true })
    writeFileSync(join(root, 'supabase/.temp/project-ref'), 'abc')
    const reportFor = (audit: Record<string, unknown>): string =>
      renderGateReport(
        runGate([
          auditStage({
            root,
            config: configFromDocument({ schemaVersion: 2, audit }),
            runner,
          }),
        ]),
      )
    const soda = 'db-quality/soda'
    expect(reportFor({ soda })).toMatch(
      /^ +passed {2}audit .*\n {2}soda: skipped, a linked target/,
    )
    expect(reportFor({ soda, inGate: false })).not.toContain('soda')
    expect(reportFor({})).not.toContain('\n')
  })
})
