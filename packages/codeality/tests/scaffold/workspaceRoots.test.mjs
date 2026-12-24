import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

import { workspaceRoots } from '../../src/scaffold/workspaceRoots.mjs'

const MEMBERS = [
  'web',
  'packages/a',
  'packages/b',
  'packages/b/nested',
  'packages/b/test/fixture',
  'packages/node_modules/dep',
  'packages/.cache',
]
const members = async ({ yaml, workspaces }) => {
  const root = await mkdtemp(join(tmpdir(), 'cq-workspace-'))
  for (const path of MEMBERS) {
    await mkdir(join(root, path), { recursive: true })
    await writeFile(join(root, path, 'package.json'), '{}')
  }
  await mkdir(join(root, 'packages/docs'))
  await writeFile(join(root, 'package.json'), JSON.stringify({ workspaces }))
  if (yaml) await writeFile(join(root, 'pnpm-workspace.yaml'), yaml)
  const roots = await workspaceRoots(root)
  return roots.map((path) => relative(root, path)).toSorted()
}

describe('workspaceRoots', () => {
  it.each([
    ['a plain directory', 'packages:\n  - web\n', ['web']],
    [
      'a list on one line',
      'packages: ["web", "packages/*"]\n',
      ['packages/a', 'packages/b', 'web'],
    ],
    [
      'comments, blank lines and the next key',
      "packages:\n  # libraries\n\n  - 'packages/*' # all\nonlyBuiltDependencies:\n  - web\n",
      ['packages/a', 'packages/b'],
    ],
    [
      'a pattern that starts with !',
      "packages:\n  - 'packages/*'\n  - '!packages/b'\n",
      ['packages/a'],
    ],
    [
      'any depth, minus a directory name',
      "packages:\n  - 'packages/**'\n  - '!**/test/**'\n",
      ['packages/a', 'packages/b', 'packages/b/nested'],
    ],
    ['the root and ./ paths', "packages:\n  - '.'\n  - ./web/\n", ['web']],
    ['braces', "packages:\n  - 'packages/{b,c}'\n", ['packages/b']],
    ['no packages key', 'onlyBuiltDependencies:\n  - web\n', []],
    ['a file that does not parse', 'packages: [\n', []],
  ])('reads %s', async (_, yaml, expected) => {
    expect(await members({ yaml })).toEqual(expected)
  })

  it('reads both forms of the package.json workspaces', async () => {
    const expected = ['packages/a', 'packages/b']
    expect(await members({ workspaces: ['packages/*'] })).toEqual(expected)
    expect(await members({ workspaces: { packages: ['packages/*'] } })).toEqual(
      expected,
    )
  })
})
