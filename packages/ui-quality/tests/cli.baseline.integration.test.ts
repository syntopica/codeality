import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runCli } from '@/cli/runCli.js'

import { captureCli } from './captureCli.js'
import { cliProject } from './cliProject.js'

describe('codeality-ui baseline', () => {
  it('passes the fixed inbox, and the baseline carries known debt', async () => {
    const fixed = cliProject(['/fixed.html'])
    const run = captureCli(fixed)
    expect(await runCli(['check'], run.io)).toBe(0)
    expect(run.out.join('')).toContain('0 findings')
    const broken = cliProject(['/broken.html'], ['light', 'dark'])
    expect(await runCli(['baseline', 'create'], captureCli(broken).io)).toBe(0)
    expect(await runCli(['baseline', 'create'], captureCli(broken).io)).toBe(2)
    const check = captureCli(broken)
    expect(await runCli(['check'], check.io)).toBe(0)
    expect(check.out.join('')).toMatch(/0 new, \d+ known, 0 resolved/)
    expect(await runCli(['baseline', 'check'], captureCli(broken).io)).toBe(0)
    expect(await runCli(['baseline', 'update'], captureCli(broken).io)).toBe(0)
    // Five full captures in a row: 17 s on a laptop, over 60 s on a shared
    // CI runner.
  }, 240_000)

  it('neither records nor accepts a screen that did not load', async () => {
    const root = cliProject(['/fixed.html', '/missing.html'])
    const file = join(root, '.codeality-ui-baseline.json')
    const create = captureCli(root)
    expect(await runCli(['baseline', 'create'], create.io)).toBe(3)
    expect(create.err.join('')).toContain('was not written')
    expect(existsSync(file)).toBe(false)
    const check = captureCli(root)
    expect(await runCli(['check', '--json'], check.io)).toBe(1)
    const { findings } = JSON.parse(check.out.join('')) as {
      findings: { fingerprint: string }[]
    }
    const recorded = JSON.stringify({
      schemaVersion: 1,
      toolVersion: '0.12.0',
      entries: findings.map((finding) => finding.fingerprint),
    })
    writeFileSync(file, recorded)
    expect(await runCli(['baseline', 'update'], captureCli(root).io)).toBe(3)
    expect(readFileSync(file, 'utf8')).toBe(recorded)
    const accepted = captureCli(root)
    expect(await runCli(['baseline', 'check'], accepted.io)).toBe(1)
    expect(accepted.out.join('')).toContain('1 new, 0 known')
  }, 240_000)
})
