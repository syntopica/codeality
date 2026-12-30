import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { planAllowedBuild } from '../../src/install/planAllowedBuild.mjs'
import { gitRepo } from '../gitRepo.mjs'

const kinds = async (version, extra = {}) => {
  const root = await gitRepo(
    await mkdtemp(join(tmpdir(), 'codeality-allow-')),
    {
      'package.json': JSON.stringify({ packageManager: `pnpm@${version}` }),
      ...extra,
    },
  )
  const operations = await planAllowedBuild(root, { project: '.' })
  return operations.map(({ kind }) => kind)
}

describe('planAllowedBuild', () => {
  it('creates no pnpm-workspace.yaml for a pnpm that would reject it', async () => {
    expect(await kinds('10.0.0')).toEqual(['manual'])
    expect(await kinds('10.0.0+sha512.abc')).toEqual(['manual'])
    expect(await kinds('9.15.0')).toEqual([])
    expect(await kinds('10.26.0')).toEqual(['file'])
  })

  it('still edits a pnpm-workspace.yaml that exists', async () => {
    const workspace = { 'pnpm-workspace.yaml': 'packages:\n  - .\n' }
    expect(await kinds('10.0.0', workspace)).toEqual(['file'])
  })

  it('edits the workspace root for a member, not the member', async () => {
    const root = await gitRepo(
      await mkdtemp(join(tmpdir(), 'codeality-allow-')),
      {
        'package.json': JSON.stringify({ packageManager: 'pnpm@10.26.0' }),
        'pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
        'packages/a/package.json': '{}',
      },
    )
    const [operation] = await planAllowedBuild(root, { project: 'packages/a' })
    expect(operation.path).toBe('pnpm-workspace.yaml')
  })
})
