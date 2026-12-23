import { execFileSync } from 'node:child_process'
import { mkdtemp, realpath, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { gitRepo } from '../gitRepo.mjs'
import { runBin } from './runBin.mjs'
import { runInProcess } from './runInProcess.mjs'

const base = async () => realpath(await mkdtemp(join(tmpdir(), 'cq-cli-')))
const json = (value) => JSON.stringify(value, null, 2)
const lines = (stdout) =>
  stdout
    .trimEnd()
    .split('\n')
    .map((line) => JSON.parse(line))

describe('codeality doctor', () => {
  it('a python-only repository gets python findings and no npm finding', async () => {
    const repo = await gitRepo(join(await base(), 'py'), {
      'pyproject.toml':
        '[project]\nname = "py"\n\n[dependency-groups]\nquality = ["syntopica-codeality-py==0.3.0"]\n',
    })
    const { code, stdout } = await runInProcess([repo, '--json', '--offline'])
    const findings = lines(stdout)
    expect(findings.length).toBeGreaterThan(0)
    expect(findings.filter((f) => f.ecosystem === 'npm')).toEqual([])
    expect(findings.some((f) => f.ecosystem === 'python')).toBe(true)
    expect(code).toBe(1)
  })

  it('a missing baseline package does not hide the wiring findings', async () => {
    const repo = await gitRepo(join(await base(), 'web'), {
      'package.json': json({
        scripts: { lint: 'eslint .' },
        devDependencies: { '@syntopica/prettier-config': '^0.3.1' },
      }),
    })
    const { stdout } = await runInProcess([repo, '--json', '--offline'])
    const findings = lines(stdout)
    expect(
      findings.find(
        (f) =>
          f.id === 'npm:packages' && f.subject === '@syntopica/eslint-config',
      ),
    ).toMatchObject({ severity: 'error', status: 'open' })
    const ids = findings.map((f) => f.id)
    expect(ids).toContain('lint-flag')
    expect(ids).toContain('ci-workflow')
  })

  it('--workspace counts each repository once, unadopted included, ignored apart', async () => {
    const root = await base()
    const alpha = await gitRepo(join(root, 'alpha'), {
      'package.json': json({
        devDependencies: { '@syntopica/prettier-config': '^0.3.1' },
      }),
    })
    await gitRepo(join(root, 'beta'), { 'package.json': json({ name: 'b' }) })
    await gitRepo(join(root, 'clone'), { 'package.json': json({ name: 'c' }) })
    await gitRepo(join(root, 'notes'), { 'README.md': '# notes\n' })
    execFileSync('git', ['worktree', 'add', '-q', join(root, 'alpha-wt')], {
      cwd: alpha,
    })
    await writeFile(
      join(root, 'codeality-workspace.json'),
      json({ ignore: [{ path: 'clone', reason: 'third-party clone' }] }),
    )

    const { stdout } = await runInProcess(['--workspace', root, '--offline'])
    expect(stdout).not.toContain('alpha-wt')
    expect(stdout).toMatch(/^alpha\s.*npm/m)
    expect(stdout).toMatch(/^beta\s.*npm.*not adopted/m)
    expect(stdout).toContain('ignored: clone (third-party clone)')
    expect(stdout).toContain(
      '2 projects: 0 fully wired, 1 not adopted, 1 unsupported, 1 ignored',
    )
  })

  it('--workspace audits the workflows of a repository with no project', async () => {
    const root = await base()
    await gitRepo(join(root, 'scripts'), {
      '.github/workflows/ci.yml':
        'on: push\njobs:\n  a:\n    steps:\n      - uses: actions/checkout@v7\n',
    })
    const args = ['--workspace', root, '--offline']
    const { code, stdout } = await runInProcess(args)
    expect(code).toBe(1)
    expect(stdout).toContain('action-pin:actions/checkout@v7')
    expect(stdout).toContain('workflow:permissions')
    expect(stdout).toContain('1 unsupported')
  })

  it('--json prints only JSON lines on stdout and the counts on stderr', async () => {
    const repo = await gitRepo(join(await base(), 'web'), {
      'package.json': json({ name: 'x' }),
    })
    const { stdout, stderr } = await runInProcess([repo, '--json', '--offline'])
    for (const line of stdout.trimEnd().split('\n')) {
      expect(() => JSON.parse(line)).not.toThrow()
    }
    expect(stderr).toMatch(/\d+ findings?:/)
  })

  it('an unknown flag is an invalid invocation', () => {
    expect(runBin(['doctor', '--frobnicate']).code).toBe(2)
    expect(runBin(['doctor', '--only']).code).toBe(2)
    expect(runBin(['doctor', 'a', 'b']).code).toBe(2)
    expect(runBin(['doctor', '--workspace', '/tmp', 'x']).code).toBe(2)
    expect(runBin(['nonsense']).code).toBe(2)
  })

  it('outside a git repository is an invalid invocation', async () => {
    expect((await runInProcess([await base()])).code).toBe(2)
  })

  it('an unreadable workspace file is an invalid invocation', async () => {
    const root = await base()
    await writeFile(join(root, 'codeality-workspace.json'), '{')
    const { code, stderr } = await runInProcess(['--workspace', root])
    expect(code).toBe(2)
    expect(stderr).toContain('codeality-workspace.json')
  })

  it('--workspace without a root scans <home>/p', async () => {
    const home = await base()
    await gitRepo(join(home, 'p', 'notes'), { 'README.md': '# n\n' })
    const { stdout } = await runInProcess(['--workspace'], { home })
    expect(stdout).toContain('unsupported: notes')
  })

  it('a workspace root reached through a symlink finds its repositories', async () => {
    const real = await base()
    await gitRepo(join(real, 'notes'), { 'README.md': '# n\n' })
    const link = join(await base(), 'link')
    await symlink(real, link)
    const { stdout } = await runInProcess(['--workspace', link])
    expect(stdout).toContain('unsupported: notes')
  })

  it('a project path reached through a symlink keeps its subprojects', async () => {
    const repo = await gitRepo(join(await base(), 'r'), {
      'pyproject.toml': '[project]\nname = "r"\n',
      'sub/pyproject.toml': '[project]\nname = "s"\n',
    })
    const link = join(await base(), 'link')
    await symlink(repo, link)
    const { stdout } = await runInProcess([
      join(link, 'sub'),
      '--json',
      '--offline',
    ])
    expect(new Set(lines(stdout).map((f) => f.project))).toContain('sub')
  })

  it('a workspace with no repository is an invalid invocation', async () => {
    const { code, stderr } = await runInProcess(['--workspace', await base()])
    expect(code).toBe(2)
    expect(stderr).toContain('no git repository')
  })

  it('--only with no matching check or ecosystem is an invalid invocation', async () => {
    const repo = await gitRepo(join(await base(), 'r'), {
      'pyproject.toml': '[project]\nname = "r"\n',
    })
    const { code, stderr } = await runInProcess([repo, '--only', 'nonsense'])
    expect(code).toBe(2)
    expect(stderr).toContain('nonsense')
  })

  it('--only narrows the run to one ecosystem', async () => {
    const repo = await gitRepo(join(await base(), 'mixed'), {
      'package.json': json({ name: 'm' }),
      'pyproject.toml': '[project]\nname = "m"\n',
    })
    const { stdout } = await runInProcess([repo, '--only', 'python', '--json'])
    expect(lines(stdout).map((f) => f.id)).toEqual(['python:adoption'])
  })

  it('a path inside the repository narrows the projects, human output', async () => {
    const repo = await gitRepo(join(await base(), 'mono'), {
      'a/pyproject.toml': '[project]\nname = "a"\n',
      'b/pyproject.toml': '[project]\nname = "b"\n',
    })
    const { stdout } = await runInProcess([join(repo, 'b')])
    expect(stdout).toContain('  b (python)')
    expect(stdout).not.toContain('  a (python)')
    expect(stdout).toMatch(/1 findings: 1 error/)
  })

  it('the bin dispatches doctor and exits with its code', async () => {
    const repo = await gitRepo(join(await base(), 'bin'), {
      'pyproject.toml': '[project]\nname = "x"\n',
    })
    const { code, stdout } = runBin(['doctor', repo, '--json'])
    expect(code).toBe(1)
    expect(lines(stdout)[0].id).toBe('python:adoption')
  })
})
