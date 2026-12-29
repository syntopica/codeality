import { access, mkdtemp, readFile, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { operationsFromLegacyFix } from '../../src/install/operationsFromLegacyFix.mjs'
import { planTestAudit } from '../../src/install/planTestAudit.mjs'
import { runInstallInProcess } from '../cli/runInstallInProcess.mjs'
import { finding } from '../doctor/finding.mjs'
import { gitRepo } from '../gitRepo.mjs'

describe('codeality install on an npm project', () => {
  it('refuses adoption with the reason instead of writing pnpm commands', async () => {
    const manifest = `${JSON.stringify({ name: 'x', scripts: {} })}\n`
    const repo = await gitRepo(
      join(await realpath(await mkdtemp(join(tmpdir(), 'cq-npm-'))), 'x'),
      { 'package.json': manifest, 'package-lock.json': '{}\n' },
    )
    const written = await runInstallInProcess([repo, '--offline', '--write'])
    expect(written.stdout).toContain(
      'adoption is written for pnpm and this project uses npm',
    )
    expect(written.ran).toHaveLength(0)
    expect(await readFile(join(repo, 'package.json'), 'utf8')).toBe(manifest)
    await expect(access(join(repo, 'lefthook.yml'))).rejects.toThrow('ENOENT')
  })

  it('runs an added gate through the project manager', async () => {
    const ctx = {
      manager: 'npm',
      project: { path: '.' },
      npm: { manifest: { scripts: { 'check:ci': 'eslint .' } } },
    }
    const audit = planTestAudit(ctx, finding({ id: 'npm:libraries' }))
    expect(audit[1].edit.value).toBe('eslint . && npm run test:audit')
    const [gate] = await operationsFromLegacyFix(
      finding({
        id: 'npm:gate',
        fix: {
          kind: 'auto',
          operation: {
            kind: 'append-to-script',
            name: 'check:ci',
            value: 'pnpm knip',
          },
        },
      }),
      ctx,
    )
    expect(gate.edit.value).toBe('eslint . && npm run knip')
  })
})
