import { mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { gitRepo } from '../gitRepo.mjs'
import { treeHash } from '../install/treeHash.mjs'
import { runBin } from './runBin.mjs'
import { runInstallInProcess } from './runInstallInProcess.mjs'

const base = async () => realpath(await mkdtemp(join(tmpdir(), 'cq-install-')))
const json = (value) => `${JSON.stringify(value, null, 2)}\n`
const adopted = (extra = {}) =>
  json({
    name: 'web',
    packageManager: 'pnpm@10.0.0',
    devDependencies: { '@syntopica/prettier-config': '^0.3.1' },
    ...extra,
  })

describe('codeality install', () => {
  it('exits 2 for an --only that names no check or ecosystem', async () => {
    const { code, stderr, stdout } = await runInstallInProcess([
      '--only',
      'npm:libaries',
    ])
    expect(code).toBe(2)
    expect(stderr).toContain('names no check or ecosystem')
    expect(stdout).toBe('')
  })

  it('plans two paths of one repository once and applies both', async () => {
    const repo = await gitRepo(join(await base(), 'web'), {
      'package.json': json({ name: 'web', packageManager: 'pnpm@10.0.0' }),
      'apps/a/package.json': adopted({ name: 'a' }),
      'apps/b/package.json': adopted({ name: 'b' }),
    })
    const { stdout, stderr, ran } = await runInstallInProcess([
      join(repo, 'apps/a'),
      join(repo, 'apps/b'),
      '--offline',
      '--write',
    ])
    expect(stderr).not.toContain('uncommitted changes')
    expect(stdout.match(/^web$/gm)).toHaveLength(2)
    expect(ran.map(([, cwd]) => cwd)).toEqual(
      expect.arrayContaining([join(repo, 'apps/a'), join(repo, 'apps/b')]),
    )
  })

  it('a dry run prints the plan, runs nothing and leaves every byte', async () => {
    const repo = await gitRepo(join(await base(), 'web'), {
      'package.json': adopted(),
    })
    const before = await treeHash(repo)
    const { code, stdout, ran } = await runInstallInProcess([repo, '--offline'])
    expect(code).toBe(1)
    expect(stdout).toContain('create   .github/workflows/ci.yml')
    const command = stdout
      .split('\n')
      .find((line) =>
        line.startsWith('  run      pnpm add -D --ignore-scripts '),
      )
    expect(command).toContain(' @syntopica/eslint-config@')
    expect(command.endsWith('  (in .)')).toBe(true)
    expect(ran).toEqual([])
    expect(await treeHash(repo)).toBe(before)
  })

  it('--json prints one object per line and nothing else on stdout', async () => {
    const repo = await gitRepo(join(await base(), 'web'), {
      'package.json': adopted(),
    })
    const { stdout } = await runInstallInProcess([repo, '--offline', '--json'])
    const lines = stdout
      .trimEnd()
      .split('\n')
      .map((line) => JSON.parse(line))
    expect(lines.length).toBeGreaterThan(1)
    expect(
      lines.find((line) => line.path === '.github/workflows/ci.yml'),
    ).toMatchObject({
      schemaVersion: 1,
      repo: 'web',
      project: '.',
      check: 'ci-workflow',
      kind: 'file',
      expect: null,
    })
    expect(
      lines.find((line) => line.kind === 'command').argv.slice(0, 2),
    ).toEqual(['pnpm', 'add'])
    expect(new Set(lines.map((line) => Object.keys(line).join())).size).toBe(1)
  })

  it('--write applies the plan, and the next run no longer plans it', async () => {
    const repo = await gitRepo(join(await base(), 'web'), {
      'package.json': adopted(),
    })
    const first = await runInstallInProcess([repo, '--offline', '--write'])
    expect(first.ran).toHaveLength(1)
    expect(first.ran[0][1]).toBe(repo)
    expect(first.stdout).toContain('after install:')
    expect(
      await readFile(join(repo, '.github/workflows/ci.yml'), 'utf8'),
    ).toContain('check:ci')
    const second = await runInstallInProcess([repo, '--offline'])
    expect(second.stdout).not.toContain('.github/workflows/ci.yml')
  })

  it('a refused repository does not stop the next one, and the run exits 3', async () => {
    const root = await base()
    const dirty = await gitRepo(join(root, 'dirty'), {
      'package.json': adopted(),
    })
    const clean = await gitRepo(join(root, 'clean'), {
      'package.json': adopted(),
    })
    await writeFile(join(dirty, 'package.json'), adopted({ version: '1.0.0' }))
    const { code, stdout, stderr, ran } = await runInstallInProcess([
      dirty,
      clean,
      '--offline',
      '--write',
    ])
    expect(code).toBe(3)
    expect(stderr).toContain(
      'codeality install: dirty: refused: uncommitted changes in package.json',
    )
    expect(stdout).toContain('clean\n')
    expect(ran.map(([, cwd]) => cwd)).toEqual([clean])
    expect(await readFile(join(dirty, 'package.json'), 'utf8')).toBe(
      adopted({ version: '1.0.0' }),
    )
  })

  it('names files of a nested project from the repository root, and never overwrites a script', async () => {
    const repo = await gitRepo(join(await base(), 'mono'), {
      'apps/web/package.json': adopted({ scripts: { lint: 'eslint .' } }),
    })
    const before = await treeHash(repo)
    const { stdout } = await runInstallInProcess([
      repo,
      '--offline',
      '--write',
      '--only',
      'npm:lint-flag',
    ])
    expect(stdout).toContain(
      'conflict apps/web/package.json: scripts.lint is "eslint ."; proposed "eslint . --max-warnings 0"',
    )
    expect(await treeHash(repo)).toBe(before)
  })

  it('guesses no package manager when two lockfiles are present', async () => {
    const repo = await gitRepo(join(await base(), 'two'), {
      'package.json': json({
        name: 'two',
        devDependencies: { '@syntopica/prettier-config': '^0.3.1' },
      }),
      'pnpm-lock.yaml': 'lockfileVersion: 9\n',
      'yarn.lock': '',
    })
    const { stdout, ran } = await runInstallInProcess([
      repo,
      '--offline',
      '--write',
      '--only',
      'npm:packages',
    ])
    expect(stdout).not.toContain('run ')
    expect(stdout).toMatch(
      /manual {3}\.: no single package manager detected for add .*\[npm:packages @syntopica\/eslint-config\]/,
    )
    expect(ran).toEqual([])
  })

  it('rejects an invalid invocation with exit 2, and the bin knows the command', async () => {
    expect((await runInstallInProcess(['--force'])).code).toBe(2)
    const outside = await base()
    const { code, stderr } = await runInstallInProcess([outside])
    expect(code).toBe(2)
    expect(stderr).toContain('is not inside a git repository')
    expect(runBin(['install', '--force']).code).toBe(2)
  })
})
