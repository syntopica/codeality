import { execFileSync } from 'node:child_process'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { shipCheck } from '../../../src/checks/repository/shipCheck.mjs'
import { gitRepo } from '../../gitRepo.mjs'

it('a repository with an origin needs a script that runs codeality ship', async () => {
  const root = await gitRepo(await mkdtemp(join(tmpdir(), 'cq-shipcheck-')), {
    'package.json': '{ "packageManager": "pnpm@12.28.0" }',
  })
  const ctx = { repo: { root } }
  expect(await shipCheck.inspect(ctx)).toEqual([])
  execFileSync('git', ['remote', 'add', 'origin', 'x'], { cwd: root })
  const [finding] = await shipCheck.inspect(ctx)
  expect(finding.level).toBe('warn')
  const [{ edit }] = await shipCheck.plan(ctx, finding)
  expect(edit.pointer).toEqual(['scripts', 'ship'])
  // Without a range, a release-age window picks a release without `ship`.
  expect(edit.value).toContain('"@syntopica/codeality@>=0.4.0" ship')
  for (const ship of [
    edit.value,
    'codeality ship --live "cat live"',
    'pnpm dlx @syntopica/codeality@0.4.0 ship',
    edit.value,
  ]) {
    await writeFile(
      join(root, 'package.json'),
      JSON.stringify({ scripts: { ship } }),
    )
    expect(await shipCheck.inspect(ctx)).toEqual([])
  }
})
