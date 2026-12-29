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
  it('refuses while another run holds the worktree and keeps its work', async () => {
    const root = await repo()
    let second
    const first = await applyPlan(root, plan(), {
      commandFor,
      run: async () => {
        second = await applyPlan(root, plan(), {
          commandFor,
          run: ok,
          allowDirty: true,
        })
        return { code: 0 }
      },
    })
    expect(second).toMatchObject({ status: 'refused', restored: [] })
    expect(second.reason).toContain('another install --write')
    expect(first.status).toBe('applied')
    expect(await text(root, '.github/workflows/ci.yml')).toBe('name: CI\n')
  })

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
    expect((await readdir(root)).join()).not.toContain('codeality-tmp')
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

  // A run killed inside the package manager: everything after it never happens,
  // and the kernel drops its lock, which a hung promise here would keep.
  const lock = async () => async () => {}
  const killed = async (root) => {
    let reached
    const inside = new Promise((resolve) => (reached = resolve))
    void applyPlan(root, plan(), {
      lock,
      commandFor,
      run: () => {
        reached()
        return new Promise(() => {})
      },
    })
    await inside
  }
  const empty = { files: [], commands: [], conflicts: [], manual: [] }

  it('restores what a killed run wrote before doing anything', async () => {
    const root = await repo()
    await killed(root)
    expect(await text(root, '.github/workflows/ci.yml')).toBe('name: CI\n')
    const result = await applyPlan(root, empty, { commandFor, run: ok })
    expect(result.restored).toContain('knip.config.ts')
    expect(await text(root, 'knip.config.ts')).toBe(files['knip.config.ts'])
    expect(await readdir(join(root, '.github/workflows'))).toEqual([])
    await expect(readFile(await journalPath(root))).rejects.toThrow()
  })

  it('keeps the edits made to a file after the run that wrote it was killed', async () => {
    const root = await repo()
    await killed(root)
    await writeFile(
      join(root, 'knip.config.ts'),
      'export default { mine: 1 }\n',
    )
    const result = await applyPlan(root, empty, { commandFor, run: ok })
    expect(result.status).toBe('refused')
    expect(result.reason).toContain('knip.config.ts')
    expect(result.reason).toContain(await journalPath(root))
    expect(await text(root, 'knip.config.ts')).toBe(
      'export default { mine: 1 }\n',
    )
    expect(await text(root, '.github/workflows/ci.yml')).toBe('name: CI\n')
  })

  it('undoes the finished commands of a run killed in a later one', async () => {
    const root = await repo()
    const [command] = plan().commands
    let calls = 0
    await new Promise((resolve) => {
      void applyPlan(root, plan({ commands: [command, command] }), {
        lock,
        commandFor,
        run: async () => {
          calls += 1
          if (calls === 2) {
            resolve()
            return new Promise(() => {})
          }
          await writeFile(join(root, 'pnpm-lock.yaml'), 'updated\n')
          return { code: 0 }
        },
      })
    })
    await applyPlan(root, empty, { commandFor, run: ok })
    expect(await text(root, 'pnpm-lock.yaml')).toBe(files['pnpm-lock.yaml'])
  })
})
