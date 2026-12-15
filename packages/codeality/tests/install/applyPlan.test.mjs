import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { applyPlan } from '../../src/install/applyPlan.mjs'
import { contentHash } from '../../src/install/contentHash.mjs'
import { journalPath } from '../../src/install/journalPath.mjs'
import { lockfilesOf } from '../../src/install/lockfilesOf.mjs'
import { gitRepo } from '../gitRepo.mjs'

const files = {
  'package.json': '{\n  "name": "x"\n}\n',
  'pnpm-lock.yaml': 'lockfileVersion: 9\n',
  'knip.config.ts': 'export default {}\n',
}
const repo = async () =>
  gitRepo(await mkdtemp(join(tmpdir(), 'codeality-apply-')), files)
const text = (root, path) => readFile(join(root, path), 'utf8')
const fileEntry = (path, next) => ({
  path,
  expect: contentHash(files[path] ?? null),
  post: contentHash(next),
  text: next,
  operations: [],
})
const plan = (extra = {}) => ({
  files: [
    fileEntry('knip.config.ts', 'export default { entry: [] }\n'),
    fileEntry('.github/workflows/ci.yml', 'name: CI\n'),
  ],
  commands: [{ project: '.', action: 'install', packages: [] }],
  conflicts: [],
  manual: [],
  ...extra,
})
const commandFor = () => ['pnpm', 'install', '--ignore-scripts']
const ok = async () => ({ code: 0 })

describe('lockfilesOf', () => {
  it('names the manifest and lockfiles of the project and of every directory above it', () => {
    expect(lockfilesOf('.')).toContain('pnpm-lock.yaml')
    expect(lockfilesOf('apps/web')).toEqual(
      expect.arrayContaining([
        'apps/web/package.json',
        'apps/pnpm-lock.yaml',
        'pnpm-lock.yaml',
        'bun.lockb',
      ]),
    )
  })
})

describe('applyPlan', () => {
  it('writes the files, runs the commands and leaves nothing behind', async () => {
    const root = await repo()
    const calls = []
    const result = await applyPlan(root, plan(), {
      commandFor,
      run: async (argv, options) => {
        calls.push([argv, options.cwd])
        return { code: 0 }
      },
    })
    expect(result).toEqual({
      status: 'applied',
      written: ['knip.config.ts', '.github/workflows/ci.yml'],
      ran: [commandFor()],
      restored: [],
    })
    expect(calls).toEqual([[commandFor(), root]])
    expect(await text(root, '.github/workflows/ci.yml')).toBe('name: CI\n')
    expect(await readdir(root)).not.toContain('knip.config.ts.codeality-tmp')
    await expect(readFile(await journalPath(root))).rejects.toThrow()
  })

  it('refuses a dirty file unless told otherwise', async () => {
    const root = await repo()
    await writeFile(join(root, 'knip.config.ts'), 'export default { a: 1 }\n')
    const dirty = plan({
      files: [
        {
          ...fileEntry('knip.config.ts', 'x\n'),
          expect: contentHash('export default { a: 1 }\n'),
        },
      ],
      commands: [],
    })
    const refused = await applyPlan(root, dirty, { commandFor, run: ok })
    expect(refused.status).toBe('refused')
    expect(refused.reason).toBe('uncommitted changes in knip.config.ts')
    expect(await text(root, 'knip.config.ts')).toBe('export default { a: 1 }\n')
    const forced = await applyPlan(root, dirty, {
      commandFor,
      run: ok,
      allowDirty: true,
    })
    expect(forced.status).toBe('applied')
    expect(await text(root, 'knip.config.ts')).toBe('x\n')
  })

  it('restores what it wrote when a later file changed since planning', async () => {
    const root = await repo()
    const stale = plan({
      files: [
        fileEntry('knip.config.ts', 'export default { entry: [] }\n'),
        { ...fileEntry('package.json', '{}\n'), expect: contentHash('other') },
      ],
    })
    const result = await applyPlan(root, stale, { commandFor, run: ok })
    expect(result.status).toBe('failed')
    expect(result.reason).toBe('package.json changed since it was planned')
    expect(result.written).toEqual([])
    expect(await text(root, 'knip.config.ts')).toBe(files['knip.config.ts'])
  })

  it('restores the manifest and the lock when the package manager fails', async () => {
    const root = await repo()
    const result = await applyPlan(root, plan(), {
      commandFor,
      run: async () => {
        await writeFile(join(root, 'package.json'), '{ "half": true }\n')
        await writeFile(join(root, 'pnpm-lock.yaml'), 'broken\n')
        await writeFile(join(root, 'yarn.lock'), 'created\n')
        return { code: 1 }
      },
    })
    expect(result.status).toBe('failed')
    expect(result.reason).toBe('pnpm install --ignore-scripts exited 1')
    expect(await text(root, 'package.json')).toBe(files['package.json'])
    expect(await text(root, 'pnpm-lock.yaml')).toBe(files['pnpm-lock.yaml'])
    expect(await text(root, 'knip.config.ts')).toBe(files['knip.config.ts'])
    expect(await readdir(root)).not.toContain('yarn.lock')
    expect(await readdir(join(root, '.github')).catch(() => [])).not.toContain(
      'ci.yml',
    )
  })

  it('restores the journal of a killed run before doing anything', async () => {
    const root = await repo()
    await writeFile(join(root, 'package.json'), '{ "half": true }\n')
    await writeFile(
      await journalPath(root),
      JSON.stringify({
        files: {
          'package.json': Buffer.from(files['package.json']).toString('base64'),
          'left.txt': null,
        },
      }),
    )
    await writeFile(join(root, 'left.txt'), 'x')
    const result = await applyPlan(
      root,
      { files: [], commands: [], conflicts: [], manual: [] },
      { commandFor, run: ok },
    )
    expect(result.restored).toEqual(['left.txt', 'package.json'])
    expect(await text(root, 'package.json')).toBe(files['package.json'])
    expect(await readdir(root)).not.toContain('left.txt')
  })
})
