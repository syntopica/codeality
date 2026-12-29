import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, describe, expect, it } from 'vitest'

import { readProjectFile } from '../../src/config/readProjectFile.mjs'
import { loadContext } from '../../src/conformance/loadContext.mjs'
import { loadExceptions } from '../../src/conformance/loadExceptions.mjs'
import { detectProjects } from '../../src/discovery/detectProjects.mjs'

const roots = []
afterAll(() =>
  Promise.all(roots.map((root) => rm(root, { recursive: true, force: true }))),
)

const repository = async (bom) => {
  const root = await mkdtemp(join(tmpdir(), 'codeality-bom-'))
  roots.push(root)
  const files = {
    'package.json': JSON.stringify({
      workspaces: ['web'],
      devDependencies: { '@syntopica/eslint-config': '^1.0.0' },
    }),
    'web/package.json': JSON.stringify({ scripts: { lint: 'eslint .' } }),
    'tsconfig.json': '{ "compilerOptions": {} }',
    'baseline.exceptions.json': '{}',
  }
  await mkdir(join(root, 'web'))
  for (const [path, text] of Object.entries(files)) {
    await writeFile(join(root, path), `${bom}${text}`)
  }
  return root
}

const read = async (root) => {
  const { scripts, members, deps, tsconfigs } = await loadContext(root, {})
  return {
    projects: await detectProjects(root),
    exceptions: await loadExceptions(root, '2026-01-01'),
    manifest: await readProjectFile(root, 'package.json'),
    context: { scripts, members, deps, tsconfigs },
  }
}

describe('JSON files saved with a byte order mark', () => {
  it('are read as the same files without it', async () => {
    const plain = await read(await repository(''))
    expect(plain.projects[0].adopted).toBe(true)
    expect(await read(await repository('\uFEFF'))).toEqual(plain)
  })
})
