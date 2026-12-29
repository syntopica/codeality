import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { describe, expect, it } from 'vitest'
import { runBin } from './runBin'

const advisory = {
  id: 1,
  url: 'https://github.com/advisories/GHSA-aaaa-bbbb-cccc',
  title: 'Invented flaw',
  severity: 'high',
  vulnerable_versions: '<2.0.0',
}

const audit = (stdout: string, allowlist?: unknown) => {
  const root = mkdtempSync(join(tmpdir(), 'audit-bun-'))
  try {
    writeFileSync(join(root, 'bun.lock'), '{}')
    writeFileSync(
      join(root, 'bun'),
      `#!${process.execPath}\nif (JSON.stringify(process.argv.slice(2)) !== '["audit","--json"]') process.exit(79); process.stdout.write(${JSON.stringify(stdout)}); process.exit(${stdout === '{}' ? '0' : '1'})\n`,
    )
    chmodSync(join(root, 'bun'), 0o755)
    if (allowlist !== undefined)
      writeFileSync(
        join(root, '.baseline-advisories.json'),
        JSON.stringify(allowlist),
      )
    return runBin('baseline-audit', root, [], { PATH: root })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

describe.skipIf(process.platform === 'win32')('audit of a bun project', () => {
  it('fails on a finding of bun audit', () => {
    const run = audit(JSON.stringify({ 'invented-package': [advisory] }))
    expect(run.status).toBe(1)
    expect(run.stderr).toContain('GHSA-aaaa-bbbb-cccc invented-package <2.0.0')
    expect(run.stderr).not.toContain('patched in')
  })

  it('passes a clean report and a waived finding', () => {
    expect(audit('{}').status).toBe(0)
    const run = audit(JSON.stringify({ 'invented-package': [advisory] }), {
      'GHSA-aaaa-bbbb-cccc': { reason: 'not reached', expires: '2999-01-01' },
    })
    expect(run.status).toBe(0)
  })

  it('stops when bun audit returns no report', () => {
    const run = audit('')
    expect(run.status).toBe(2)
    expect(run.stderr).toContain('bun audit did not return JSON')
  })
})
