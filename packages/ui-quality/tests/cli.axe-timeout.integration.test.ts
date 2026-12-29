import { existsSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { BASELINE_FILENAME } from '@/baseline/BASELINE_FILENAME.js'
import { runCli } from '@/cli/runCli.js'
import { captureCli } from '@tests/captureCli.js'
import { CLI_CONFIG } from '@tests/CLI_CONFIG.js'

const site = fileURLToPath(new URL('fixtures/site', import.meta.url))

describe('codeality-ui with an accessibility audit that times out', () => {
  it('writes no baseline, and reports it whatever the baseline carries', async () => {
    const root = mkdtempSync(join(tmpdir(), 'uiq-'))
    writeFileSync(
      join(root, CLI_CONFIG),
      JSON.stringify({
        baseUrl: `file://${site}`,
        routes: ['/fixed.html'],
        viewports: [{ width: 1440, height: 900 }],
        colorSchemes: ['light'],
        axe: { timeoutMs: 1 },
      }),
    )
    const created = captureCli(root)
    expect(await runCli(['baseline', 'create'], created.io)).toBe(3)
    expect(created.err.join('')).toContain('a11y/axe-timeout')
    expect(existsSync(join(root, BASELINE_FILENAME))).toBe(false)

    const report = captureCli(root)
    await runCli(['check', '--json'], report.io)
    const { findings } = JSON.parse(report.out.join('')) as {
      findings: { fingerprint: string }[]
    }
    writeFileSync(
      join(root, BASELINE_FILENAME),
      JSON.stringify({
        schemaVersion: 1,
        toolVersion: '0.0.0',
        entries: findings.map(({ fingerprint }) => fingerprint),
      }),
    )
    const checked = captureCli(root)
    expect(await runCli(['baseline', 'check'], checked.io)).toBe(1)
    expect(checked.out.join('')).toContain('a11y/axe-timeout')
  }, 120_000)
})
