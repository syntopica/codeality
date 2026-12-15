import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { readWorkspaceConfig } from '../../src/discovery/readWorkspaceConfig.mjs'

const root = () => mkdtemp(join(tmpdir(), 'cq-wsconf-'))

describe('readWorkspaceConfig', () => {
  it('is empty without a file', async () => {
    expect(await readWorkspaceConfig(await root())).toEqual({ ignore: [] })
  })

  it('reads ignored repositories with their reason', async () => {
    const dir = await root()
    const ignore = [{ path: 'mempalace', reason: 'third-party clone' }]
    await writeFile(
      join(dir, 'codeality-workspace.json'),
      JSON.stringify({ ignore }),
    )
    expect(await readWorkspaceConfig(dir)).toEqual({ ignore })
  })

  it('normalizes each path the way discovery spells it', async () => {
    const dir = await root()
    await writeFile(
      join(dir, 'codeality-workspace.json'),
      JSON.stringify({
        ignore: ['foo/', './bar', 'clones//baz/', './a/../qux'].map((path) => ({
          path,
          reason: 'r',
        })),
      }),
    )
    expect(
      (await readWorkspaceConfig(dir)).ignore.map((entry) => entry.path),
    ).toEqual(['foo', 'bar', 'clones/baz', 'qux'])
  })

  it('rejects invalid JSON and an entry without a reason', async () => {
    const dir = await root()
    await writeFile(join(dir, 'codeality-workspace.json'), '{')
    await expect(readWorkspaceConfig(dir)).rejects.toThrow(
      /codeality-workspace.json/,
    )
    await writeFile(
      join(dir, 'codeality-workspace.json'),
      JSON.stringify({ ignore: [{ path: 'x' }] }),
    )
    await expect(readWorkspaceConfig(dir)).rejects.toThrow(/reason/)
  })
})
