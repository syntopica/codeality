import { execFileSync } from 'node:child_process'
import { chmod, mkdtemp, readFile, realpath, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runInstallInProcess } from '../cli/runInstallInProcess.mjs'
import { consumerFixture } from './consumerFixture.mjs'
import { fakeManager } from './fakeManager.mjs'
import { treeHash } from './treeHash.mjs'

const fixture = async (mutate) =>
  consumerFixture(
    join(await realpath(await mkdtemp(join(tmpdir(), 'cq-accept-'))), 'app'),
    mutate,
  )
const install = (repo, flags = [], options = {}) =>
  runInstallInProcess([repo, '--offline', ...flags], {
    run: fakeManager(),
    ...options,
  })
const changed = (repo) =>
  execFileSync('git', ['status', '--porcelain'], {
    cwd: repo,
    encoding: 'utf8',
  })
    .split('\n')
    .filter(Boolean)
    .map((line) => line.slice(3))
    .sort()
const edit = (name, change) => (files) => {
  files[name] = change(files[name])
}
const manifest = (change) =>
  edit('package.json', (text) => {
    const parsed = JSON.parse(text)
    change(parsed)
    return `${JSON.stringify(parsed, null, 2)}\n`
  })

describe('codeality install acceptance', () => {
  it('plans nothing for a wired consumer and leaves it byte-identical', async () => {
    const repo = await fixture()
    const before = await treeHash(repo)
    const { code, stdout, ran } = await install(repo, ['--write'])
    expect(stdout).toBe('app\n  nothing to do\n')
    expect(code).toBe(0)
    expect(ran).toEqual([])
    expect(await treeHash(repo)).toBe(before)
  })

  it('adds a missing baseline package, then plans nothing', async () => {
    const repo = await fixture(
      manifest((parsed) => {
        delete parsed.devDependencies['@syntopica/prettier-config']
      }),
    )
    const dry = await install(repo)
    expect(dry.code).toBe(1)
    expect(dry.stdout).toContain(
      'run      pnpm add -D --ignore-scripts @syntopica/prettier-config@^0.3.1  (in .)',
    )
    expect(changed(repo)).toEqual([])

    const written = await install(repo, ['--write'])
    expect(written.code).toBe(0)
    expect(written.stdout).toContain('after install:\napp\n  nothing to do\n')
    expect(changed(repo)).toEqual(['package.json', 'pnpm-lock.yaml'])
    expect((await install(repo, ['--write', '--allow-dirty'])).ran).toEqual([])
  })

  it.each([
    ['.pnpmfile.cjs', 'module.exports = {}\n'],
    ['.pnpmfile.mjs', 'export const hooks = {}\n'],
    ['.npmrc', 'pnpmfile=tools/hooks.cjs\n'],
    ['.npmrc', '"global-pnpmfile" = tools/hooks.cjs\n'],
    ['pnpm-workspace.yaml', 'pnpmfile: tools/hooks.cjs\n'],
    ['pnpm-workspace.yaml', 'globalPnpmfile: tools/hooks.cjs\n'],
    [
      'pnpm-workspace.yaml',
      "configDependencies:\n  '@acme/pnpm-plugin-x': 1.0.0+sha512-x\n",
    ],
  ])('writes and runs nothing when %s loads a pnpmfile', async (name, text) => {
    const repo = await fixture((files) => {
      manifest((parsed) => {
        delete parsed.devDependencies['@syntopica/prettier-config']
      })(files)
      files['.github/workflows/ci.yml'] = null
      files[name] = `${files[name] ?? ''}${text}`
    })
    const before = await treeHash(repo)
    const { code, stdout, ran } = await install(repo, ['--write'])
    expect(stdout).toMatch(
      /By hand: pnpm add -D --ignore-scripts (?:-w )?@syntopica\/prettier-config@/,
    )
    expect(stdout).toContain(
      `manual   .: ${name} makes pnpm run the repository's own code, so install writes nothing here.`,
    )
    expect(stdout).toContain('By hand: change .github/workflows/ci.yml')
    expect(code).toBe(1)
    expect(ran).toEqual([])
    expect(await treeHash(repo)).toBe(before)
  })

  it('still writes when a config dependency is not a pnpm plugin', async () => {
    const repo = await fixture((files) => {
      files['.github/workflows/ci.yml'] = null
      files['pnpm-workspace.yaml'] =
        `${files['pnpm-workspace.yaml'] ?? ''}configDependencies:\n  shared-patches: 1.0.0+sha512-x\n`
    })
    expect((await install(repo)).stdout).toContain(
      'create   .github/workflows/ci.yml',
    )
  })

  it('creates a missing CI workflow, then plans nothing', async () => {
    const repo = await fixture((files) => {
      files['.github/workflows/ci.yml'] = null
      files['.github/dependabot.yml'] = null
    })
    const dry = await install(repo)
    expect(dry.stdout).toContain(
      'create   .github/workflows/ci.yml  [ci-workflow]',
    )
    const written = await install(repo, ['--write'])
    expect(written.code).toBe(0)
    expect(changed(repo)).toEqual(['.github/'])
    expect((await install(repo)).stdout).toBe('app\n  nothing to do\n')
  })

  it('updates a lock that is behind its range and touches only the lock', async () => {
    const repo = await fixture()
    const lock = await readFile(join(repo, 'pnpm-lock.yaml'), 'utf8')
    const locked =
      /'@syntopica\/eslint-config':\n\s+specifier: \S+\n\s+version: (\S+)/.exec(
        lock,
      )[1]
    const [major, minor, patch] = locked.split('.').map(Number)
    const latest = `${major}.${minor}.${patch + 1}`
    const versions = Object.fromEntries(
      [
        ...lock.matchAll(/'([^']+)':\n\s+specifier: \S+\n\s+version: (\S+)/g),
      ].map(([, name, version]) => [name, version]),
    )
    versions['@syntopica/eslint-config'] = latest
    const fetch = async (url) => {
      const name = decodeURIComponent(new URL(url).pathname.slice(1))
      return {
        ok: Boolean(versions[name]),
        status: versions[name] ? 200 : 404,
        json: async () => ({ 'dist-tags': { latest: versions[name] } }),
      }
    }
    const online = (flags = []) =>
      runInstallInProcess([repo, ...flags], {
        run: fakeManager(versions),
        fetch,
      })
    const dry = await online()
    expect(dry.stdout).toContain(
      'run      pnpm update --ignore-scripts @syntopica/eslint-config  (in .)',
    )
    const written = await online(['--write'])
    expect(written.code).toBe(0)
    expect(written.stdout).toContain('after install:\napp\n  nothing to do\n')
    expect(changed(repo)).toEqual(['pnpm-lock.yaml'])
    expect(await readFile(join(repo, 'pnpm-lock.yaml'), 'utf8')).toContain(
      `version: ${latest}`,
    )
  })

  it('reinstalls a hook that lost its executable bit', async () => {
    const repo = await fixture()
    await chmod(join(repo, '.git/hooks/pre-commit'), 0o644)
    const dry = await install(repo)
    expect(dry.stdout).toContain('run      pnpm exec lefthook install  (in .)')
    const written = await install(repo, ['--write'])
    expect(written.code).toBe(0)
    expect(written.stdout).toContain('after install:\napp\n  nothing to do\n')
    expect(
      (await stat(join(repo, '.git/hooks/pre-commit'))).mode & 0o111,
    ).not.toBe(0)
    expect(changed(repo)).toEqual([])
  })

  it('proposes, and does not write, a change to a script the project owns', async () => {
    const repo = await fixture(
      manifest((parsed) => {
        parsed.scripts.lint = 'eslint src'
      }),
    )
    const before = await treeHash(repo)
    const { code, stdout, ran } = await install(repo, ['--write'])
    expect(stdout).toContain(
      'conflict package.json: scripts.lint is "eslint src"; proposed "eslint src --max-warnings 0"  [lint-flag]',
    )
    expect(code).toBe(1)
    expect(ran).toEqual([])
    expect(await treeHash(repo)).toBe(before)
  })

  it.each([
    [
      'a preset removed from the ESLint config',
      edit('eslint.config.ts', (text) =>
        text.replace('  ...createCodeQualityConfig(),\n', ''),
      ),
      '[eslint:presets code-quality]',
    ],
    [
      'an expired waiver',
      (files) => {
        files['baseline.exceptions.json'] =
          '{ "gate:knip": { "reason": "later", "expires": "2020-01-01" } }\n'
      },
      'manual   .: waiver for `gate:knip` expired on 2020-01-01. Reason given: later. Re-check it, then renew or remove it.  [exceptions:gate:knip]',
    ],
  ])('leaves %s to a person', async (_name, mutate, marker) => {
    const repo = await fixture(mutate)
    const before = await treeHash(repo)
    const { code, stdout, ran } = await install(repo, ['--write'])
    expect(stdout).toContain('manual ')
    expect(stdout).toContain(marker)
    expect(stdout).not.toMatch(/^ {2}(?:create|edit|run) /m)
    expect(code).toBe(1)
    expect(ran).toEqual([])
    expect(await treeHash(repo)).toBe(before)
  })
})
