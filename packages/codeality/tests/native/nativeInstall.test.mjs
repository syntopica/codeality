import { mkdtemp, readdir, readFile, realpath, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { runInstallInProcess } from '../cli/runInstallInProcess.mjs'
import { gitRepo } from '../gitRepo.mjs'
import { treeHash } from '../install/treeHash.mjs'

const repoWith = async (files) =>
  gitRepo(
    join(await realpath(await mkdtemp(join(tmpdir(), 'cq-native-'))), 'app'),
    { 'renovate.json': '{ "extends": ["config:best-practices"] }', ...files },
  )
const lines = (entries) =>
  `Installed 5 packages\n${entries.map((entry) => JSON.stringify({ detail: 'd', content: null, ...entry })).join('\n')}\n`
// Answers `init` with the given plan and succeeds at everything else.
const tool = (entries) => async (argv) =>
  argv.includes('--check')
    ? { code: 2, output: lines(entries) }
    : { code: 0, output: '' }
const offlineFetch = async () => {
  throw new Error('no registry in a test')
}

describe('install in other ecosystems', () => {
  it('adopts a Python project from the plan of codeality-py init', async () => {
    const repo = await repoWith({
      'tools/x/pyproject.toml': '[project]\nname = "x"\n',
      'tools/x/mypy.ini': '[mypy]\n',
    })
    const run = tool([
      { path: 'ruff.toml', disposition: 'create', content: 'a = 1\n' },
      { path: 'mypy.ini', disposition: 'conflict', detail: 'differs' },
      {
        path: 'pyproject.toml',
        disposition: 'merge',
        detail: 'adds the group',
        content: '[project]\nname = "x"\n[tool.deptry]\n',
      },
      {
        path: '../../.github/workflows/quality.yml',
        disposition: 'create',
        content: 'name: quality\n',
      },
    ])
    const before = await treeHash(repo)
    const dry = await runInstallInProcess([repo], { run, fetch: offlineFetch })
    expect(await treeHash(repo)).toBe(before)
    expect(dry.ran.map(([argv]) => argv)).toEqual([
      expect.stringMatching(
        /^uvx --from syntopica-codeality-py==\d+\.\d+\.\d+ codeality-py init --project \S+\/tools\/x --check --json --ci$/,
      ),
    ])
    expect(dry.stdout).toBe(`app
  create   .github/workflows/quality.yml  [python:adoption]
  edit     tools/x/pyproject.toml: adds the group  [python:adoption]
  create   tools/x/ruff.toml  [python:adoption]
  run      uv lock  (in tools/x)
  conflict tools/x/mypy.ini: differs  [python:adoption]
`)

    const { ran } = await runInstallInProcess([repo, '--write'], {
      run,
      fetch: offlineFetch,
    })
    expect(ran.map(([argv]) => argv)).toContain('uv lock')
    expect(await readFile(join(repo, 'tools/x/ruff.toml'), 'utf8')).toBe(
      'a = 1\n',
    )
    expect(await readFile(join(repo, 'tools/x/mypy.ini'), 'utf8')).toBe(
      '[mypy]\n',
    )
  })

  it('leaves a project to a person when the tool gives no plan', async () => {
    const repo = await repoWith({ 'Cargo.toml': '[package]\nname = "a"\n' })
    const { stdout } = await runInstallInProcess([repo, '--offline'], {
      run: async () => ({ code: 2, output: "error: unexpected '--json'" }),
    })
    expect(stdout).toMatch(
      /manual {3}\.: cargo-baseline init gave no plan: error: unexpected '--json'\. To update it: cargo install/,
    )
  })

  it('refuses a path outside the repository', async () => {
    const repo = await repoWith({ 'Cargo.toml': '[package]\nname = "a"\n' })
    const { stdout } = await runInstallInProcess([repo, '--offline'], {
      run: tool([{ path: '../x', disposition: 'create', content: '' }]),
    })
    expect(stdout).toContain('outside the repository')
    expect(stdout).not.toContain('create')
  })

  it('refuses to write through a link that leaves the repository', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'cq-outside-'))
    const repo = await repoWith({ 'Cargo.toml': '[package]\nname = "a"\n' })
    await symlink(outside, join(repo, 'linked'))
    await symlink(join(outside, 'y'), join(repo, 'y.toml'))
    await symlink(join(outside, 'z'), join(repo, 'z.toml.codeality-tmp'))
    const plant = (path) =>
      runInstallInProcess([repo, '--offline', '--write', '--allow-dirty'], {
        run: tool([{ path, disposition: 'create', content: 'a' }]),
      })
    await plant('y.toml')
    await plant('z.toml')
    expect(await readdir(outside)).toEqual([])
    const { code, stderr } = await plant('linked/new/x.toml')
    expect(code).toBe(3)
    expect(stderr).toContain('linked/new/x.toml resolves outside')
    expect(await readdir(outside)).toEqual([])
  })

  it('moves the pin of a release in the workflow', async () => {
    const workflow = `jobs:
  go:
    steps:
      - run: go install github.com/syntopica/codeality/packages/codeality-go/cmd/codeality-go@v0.0.9
`
    const repo = await repoWith({
      'go.mod': 'module example.com/a\n',
      'codeality-go.yaml': '',
      '.github/workflows/codeality.yml': workflow,
    })
    const { stdout } = await runInstallInProcess(
      [repo, '--offline', '--write', '--only', 'go'],
      { run: tool([]) },
    )
    expect(stdout).toContain('codeality-go@v0.0.9 to codeality-go@v')
    expect(
      await readFile(join(repo, '.github/workflows/codeality.yml'), 'utf8'),
    ).not.toContain('0.0.9')
  })
})
