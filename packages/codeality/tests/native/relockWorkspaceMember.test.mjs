import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { applyPlan } from '../../src/install/applyPlan.mjs'
import { planToolUpgrade } from '../../src/native/planToolUpgrade.mjs'
import { relockCommand } from '../../src/native/relockCommand.mjs'
import { gitRepo } from '../gitRepo.mjs'

const member = async (manifest, lock) => {
  const root = await gitRepo(
    await mkdtemp(join(tmpdir(), 'codeality-member-')),
    { [`pkgs/a/${manifest}`]: 'name: a\n', [lock]: 'before\n' },
  )
  const abs = join(root, 'pkgs/a')
  return { root, abs, path: 'pkgs/a' }
}
// The manager rewrites the lock of the workspace root, then fails.
const fail = async (root, lock, command) =>
  applyPlan(
    root,
    { files: [], commands: [command], conflicts: [], manual: [] },
    {
      run: async () => {
        await writeFile(join(root, lock), 'after\n')
        return { code: 1 }
      },
    },
  )

describe.each([
  ['python', 'pyproject.toml', 'uv.lock', { id: 'py-lock' }],
  [
    'dart',
    'pubspec.yaml',
    'pubspec.lock',
    { id: 'x', data: { tool: 'codeality_lints', from: '1', to: '2' } },
  ],
])('a %s workspace member', (ecosystem, manifest, lock, finding) => {
  it.each(['relock', 'upgrade'])(
    'gets the root lock back after a failed %s',
    async (kind) => {
      const { root, ...where } = await member(manifest, lock)
      const project = { ecosystem, ...where }
      const operations =
        kind === 'relock'
          ? [{ action: 'lock', ...(await relockCommand(project)) }]
          : await planToolUpgrade({ project }, finding)
      const command = { ...operations[0], project: where.path, operations }
      const result = await fail(root, lock, command)
      expect(result.status).toBe('failed')
      expect(await readFile(join(root, lock), 'utf8')).toBe('before\n')
    },
  )
})
