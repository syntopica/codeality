import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { actionPinsCheck } from '../../../src/checks/workflows/actionPinsCheck.mjs'

const roots = []
afterAll(() =>
  Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))),
)

const action = (uses) =>
  `runs:\n  using: composite\n  steps:\n    - uses: ${uses}\n`

describe('workflow:pins in local actions', () => {
  it('reports an unpinned action with the file that uses it', async () => {
    const root = await mkdtemp(join(tmpdir(), 'codeality-pins-'))
    roots.push(root)
    const files = {
      '.github/workflows/ci.yml':
        'on: push\njobs:\n  ci:\n    steps:\n      - uses: ./.github/actions/setup\n      - uses: ./tools/build\n',
      '.github/actions/setup/action.yml': action('foo/bar@main'),
      '.github/actions/unused/deep/action.yaml': action('foo/unused@v1'),
      'tools/build/action.yml': action('foo/build@v2'),
      '.github/actions/setup/node_modules/dep/action.yml':
        action('foo/vendored@v1'),
      'elsewhere/action.yml': action('foo/linked@v1'),
    }
    for (const [path, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, path)), { recursive: true })
      await writeFile(join(root, path), text)
    }
    await symlink(join(root, 'elsewhere'), join(root, '.github/actions/link'))
    await symlink('..', join(root, '.github/actions/up'))
    const findings = await actionPinsCheck.inspect({ repo: { root } })
    expect(
      Object.fromEntries(findings.map((f) => [f.data.ref, f.evidence])),
    ).toEqual({
      'foo/bar@main': [{ path: '.github/actions/setup/action.yml', line: 4 }],
      'foo/unused@v1': [
        { path: '.github/actions/unused/deep/action.yaml', line: 4 },
      ],
      'foo/build@v2': [{ path: 'tools/build/action.yml', line: 4 }],
    })
  })
})
