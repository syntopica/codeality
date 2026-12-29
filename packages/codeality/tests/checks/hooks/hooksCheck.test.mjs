import { execFileSync } from 'node:child_process'
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import { hooksCheck } from '../../../src/checks/hooks/hooksCheck.mjs'
import { PRE_PUSH_SECRET_SCAN } from '../../../src/hooks/prePushSecretScan.mjs'
import { PRE_PUSH_SECRET_SCRIPT_PATH } from '../../../src/hooks/prePushSecretScriptPath.mjs'
import { readHookState } from '../../../src/hooks/readHookState.mjs'
import { readLefthookCommands } from '../../../src/hooks/readLefthookCommands.mjs'
import { applyEdit } from '../../../src/install/applyEdit.mjs'
import { planHook } from '../../../src/install/planHook.mjs'
import { gitRepo } from '../../gitRepo.mjs'

const FULL = `pre-commit:
  commands:
    lint:
      run: pnpm lint:staged
    format:
      run: prettier --check {staged_files}
commit-msg:
  jobs:
    - run: pnpm exec commitlint --edit {1}
pre-push:
  scripts:
    secrets.sh:
      runner: sh
`
const SCRIPT = {
  [PRE_PUSH_SECRET_SCRIPT_PATH]:
    '#!/bin/sh\nexec gitleaks git --redact --log-opts=origin/main..HEAD\n',
}
const commandScan = (run) =>
  `${FULL.slice(0, FULL.indexOf('pre-push:'))}pre-push:
  commands:
    secrets:
      run: ${run}
`
const base = async () => realpath(await mkdtemp(join(tmpdir(), 'cq-hooks-')))
const installHook = async (hooksDir, name, mode = 0o755) => {
  await mkdir(hooksDir, { recursive: true })
  await writeFile(join(hooksDir, name), '#!/bin/sh\nlefthook run "$0" "$@"\n')
  await chmod(join(hooksDir, name), mode)
}
const ctxFor = (root) => ({ repo: { root } })
const brief = (findings) => findings.map((f) => [f.subject, f.level])

// Every file operation of the plans for these findings, applied in order.
const applyPlanned = async (repo, findings) => {
  const plans = []
  for (const finding of findings) {
    plans.push(await planHook(ctxFor(repo), finding))
  }
  for (const { path, edit } of plans.flat()) {
    const file = join(repo, path)
    const current = await readFile(file, 'utf8').catch(() => null)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, applyEdit(current, edit).text)
  }
}

describe('readHookState', () => {
  it('a linked worktree resolves the main checkout hooks dir', async () => {
    const dir = await base()
    const repo = await gitRepo(join(dir, 'repo'))
    execFileSync('git', ['worktree', 'add', '-q', join(dir, 'wt')], {
      cwd: repo,
    })
    const state = await readHookState(join(dir, 'wt'))
    expect(state.hooksDir).toBe(join(repo, '.git/hooks'))
    expect(state.configured).toBe(false)
  })

  it('honours core.hooksPath and reads executable bit and manager', async () => {
    const repo = await gitRepo(join(await base(), 'repo'))
    execFileSync('git', ['config', 'core.hooksPath', '.githooks'], {
      cwd: repo,
    })
    await installHook(join(repo, '.githooks'), 'pre-commit')
    await installHook(join(repo, '.githooks'), 'pre-push', 0o644)
    const state = await readHookState(repo)
    expect(state.hooksDir).toBe(join(repo, '.githooks'))
    expect(state.configured).toBe(true)
    expect(state.hooks['pre-commit']).toEqual({
      exists: true,
      executable: true,
      manager: 'lefthook',
    })
    expect(state.hooks['pre-push'].executable).toBe(false)
    expect(state.hooks['commit-msg']).toEqual({
      exists: false,
      executable: false,
      manager: null,
    })
  })
})

describe('readLefthookCommands', () => {
  it('reads jobs nested in a group, at any depth', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'lefthook.yml': `pre-commit:
  jobs:
    - name: staged
      group:
        parallel: true
        jobs:
          - run: pnpm exec eslint {staged_files}
          - group:
              jobs:
                - run: pnpm exec prettier --check {staged_files}
    - run: pnpm test:affected
`,
    })
    expect(await readLefthookCommands(repo)).toEqual({
      'pre-commit': [
        'pnpm exec eslint {staged_files}',
        'pnpm exec prettier --check {staged_files}',
        'pnpm test:affected',
      ],
    })
  })

  it('leaves out what lefthook never runs on a plain commit or push', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'lefthook.yml': `pre-commit:
  commands:
    lint:
      run: pnpm exec eslint {staged_files}
      skip: true
    format:
      run: pnpm exec prettier --check {staged_files}
      skip: [merge, rebase]
  jobs:
    - run: pnpm test:affected
      only: merge
    - group:
        jobs:
          - run: pnpm exec oxlint
      skip: true
    - run: pnpm knip
      only:
        - ref: main
pre-push:
  skip: true
  commands:
    secrets:
      run: gitleaks git --redact
commit-msg:
  commands:
    commitlint:
      run: pnpm exec commitlint --edit {1}
      only: [merge, rebase]
`,
    })
    expect(await readLefthookCommands(repo)).toEqual({
      'pre-commit': ['pnpm exec prettier --check {staged_files}', 'pnpm knip'],
    })
  })

  it('reads commands and jobs per hook, null without a config', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      ...SCRIPT,
      'lefthook.yml': FULL,
    })
    expect(await readLefthookCommands(repo)).toEqual({
      'pre-commit': ['pnpm lint:staged', 'prettier --check {staged_files}'],
      'commit-msg': ['pnpm exec commitlint --edit {1}'],
      'pre-push': ['exec gitleaks git --redact --log-opts=origin/main..HEAD'],
    })
    expect(
      await readLefthookCommands(await gitRepo(join(await base(), 'x'))),
    ).toBeNull()
  })
})

describe('hooks', () => {
  it('a lefthook.yml with only pre-commit misses commit-msg and pre-push', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
      'lefthook.yml':
        'pre-commit:\n  commands:\n    lint:\n      run: pnpm exec eslint {staged_files}\n',
    })
    await installHook(join(repo, '.git/hooks'), 'pre-commit')
    expect(brief(await hooksCheck.inspect(ctxFor(repo)))).toEqual([
      ['commit-msg', 'error'],
      ['pre-push', 'error'],
    ])
  })

  it('a hook wired but not installed, or not executable, is a warning', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
      ...SCRIPT,
      'lefthook.yml': FULL,
    })
    await installHook(join(repo, '.git/hooks'), 'pre-commit')
    await installHook(join(repo, '.git/hooks'), 'pre-push', 0o644)
    const findings = await hooksCheck.inspect(ctxFor(repo))
    expect(brief(findings)).toEqual([
      ['commit-msg', 'warn'],
      ['pre-push', 'warn'],
    ])
    expect(findings[1].actual).toBe(
      `${join(repo, '.git/hooks/pre-push')} is not executable`,
    )
  })

  it('a package script the hook runs is followed to its tool', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': JSON.stringify({
        scripts: { 'lint:staged': 'eslint --fix' },
      }),
      ...SCRIPT,
      'lefthook.yml': FULL.replace(
        'prettier --check {staged_files}',
        'echo ok',
      ),
    })
    for (const hook of ['pre-commit', 'commit-msg', 'pre-push']) {
      await installHook(join(repo, '.git/hooks'), hook)
    }
    expect(await hooksCheck.inspect(ctxFor(repo))).toEqual([])
  })

  it('a custom hook is judged by its own text', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
    })
    await mkdir(join(repo, '.git/hooks'), { recursive: true })
    await writeFile(
      join(repo, '.git/hooks/pre-commit'),
      '#!/bin/sh\nnpx prettier --check .\n',
    )
    await chmod(join(repo, '.git/hooks/pre-commit'), 0o755)
    const findings = await hooksCheck.inspect(ctxFor(repo))
    expect(brief(findings)).toEqual([
      ['commit-msg', 'error'],
      ['pre-push', 'error'],
    ])
  })

  it.each([
    'uv run ruff check {staged_files}',
    'uv run codeality-py gate',
    'dart format --set-exit-if-changed .',
    'golangci-lint run',
    'cargo fmt --check',
    'swift-format lint -r .',
  ])('%s satisfies pre-commit', async (run) => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
      ...SCRIPT,
      'lefthook.yml': FULL.replace('pnpm lint:staged', run).replace(
        'prettier --check {staged_files}',
        'echo ok',
      ),
    })
    for (const hook of ['pre-commit', 'commit-msg', 'pre-push']) {
      await installHook(join(repo, '.git/hooks'), hook)
    }
    expect(await hooksCheck.inspect(ctxFor(repo))).toEqual([])
  })

  it.each([
    [
      'lefthook.toml',
      '[pre-commit.commands.lint]\nrun = "eslint ."\n[[commit-msg.jobs]]\nrun = "commitlint --edit {1}"\n',
    ],
    [
      '.lefthook.jsonc',
      '{ // hooks\n  "pre-commit": { "commands": { "lint": { "run": "eslint ." } } },\n  "commit-msg": { "jobs": [{ "run": "commitlint --edit {1}" }] } }',
    ],
    [
      '.config/lefthook.yaml',
      'pre-commit:\n  commands:\n    lint:\n      run: eslint .\ncommit-msg:\n  jobs:\n    - run: commitlint --edit {1}\n',
    ],
  ])('reads %s and names it', async (name, text) => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
      [name]: text,
    })
    expect(await readLefthookCommands(repo)).toEqual({
      'pre-commit': ['eslint .'],
      'commit-msg': ['commitlint --edit {1}'],
    })
    const missing = (await hooksCheck.inspect(ctxFor(repo))).find(
      (finding) => finding.subject === 'pre-push',
    )
    expect(missing.evidence).toEqual([{ path: name, line: null }])
    expect(await planHook(ctxFor(repo), missing)).toBeNull()
  })

  it('a pre-commit that only runs the affected tests does not lint', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
      ...SCRIPT,
      'lefthook.yml': FULL.replace(
        'pnpm lint:staged',
        'uv run codeality-py affected',
      ).replace('prettier --check {staged_files}', 'echo ok'),
    })
    expect(brief(await hooksCheck.inspect(ctxFor(repo)))[0]).toEqual([
      'pre-commit',
      'error',
    ])
  })

  it('asks for no commitlint where there is no package.json', async () => {
    const repo = await gitRepo(join(await base(), 'repo'))
    const findings = await hooksCheck.inspect(ctxFor(repo))
    expect(findings.map((f) => f.subject)).toEqual(['pre-commit', 'pre-push'])
  })

  it('install appends the hooks a lefthook.yml does not have', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{ "packageManager": "pnpm@12.28.0" }',
      'lefthook.yml': 'pre-commit:\n  commands:\n    l:\n      run: eslint .\n',
    })
    const plan = async (subject) =>
      planHook(ctxFor(repo), { id: 'hooks', subject, severity: 'error' })
    const [edit, command] = await plan('commit-msg')
    expect(edit.edit.content).toContain('pnpm exec commitlint --edit {1}')
    expect(command.action).toBe('hooks')
    const [script, hook] = await plan('pre-push')
    expect(script.path).toBe(PRE_PUSH_SECRET_SCRIPT_PATH)
    expect(hook.edit.content).toContain('scripts:')
    expect(await plan('pre-commit')).toBe(null)
  })

  it('a pre-push scan of the whole history is a warning install can close', async () => {
    const lefthook = commandScan
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': JSON.stringify({
        scripts: { 'secrets:check': 'gitleaks detect --redact' },
      }),
      'lefthook.yml': lefthook('gitleaks detect --no-banner --redact'),
    })
    for (const hook of ['pre-commit', 'commit-msg', 'pre-push']) {
      await installHook(join(repo, '.git/hooks'), hook)
    }
    const findings = await hooksCheck.inspect(ctxFor(repo))
    expect(brief(findings)).toEqual([
      ['pre-push:range', 'warn'],
      ['pre-push:skippable', 'warn'],
    ])
    const [finding] = findings
    await applyPlanned(repo, findings)
    expect((await readLefthookCommands(repo))['pre-push']).toEqual([
      `exec ${PRE_PUSH_SECRET_SCAN}`,
    ])
    expect(await hooksCheck.inspect(ctxFor(repo))).toEqual([])
    await rm(join(repo, PRE_PUSH_SECRET_SCRIPT_PATH))

    // Through a package script, and not the baseline's line: reported only.
    await writeFile(
      join(repo, 'lefthook.yml'),
      lefthook('pnpm run secrets:check'),
    )
    expect(brief(await hooksCheck.inspect(ctxFor(repo)))).toEqual([
      ['pre-push:range', 'warn'],
      ['pre-push:skippable', 'warn'],
    ])
    expect(await planHook(ctxFor(repo), finding)).toBe(null)
  })

  it('a scan under commands or jobs is one lefthook can skip', async () => {
    for (const text of [
      commandScan(PRE_PUSH_SECRET_SCAN),
      FULL.slice(0, FULL.indexOf('pre-push:')) +
        `pre-push:\n  jobs:\n    - run: ${PRE_PUSH_SECRET_SCAN}\n`,
    ]) {
      const repo = await wired({ 'lefthook.yml': text })
      expect(brief(await hooksCheck.inspect(ctxFor(repo)))).toEqual([
        ['pre-push:skippable', 'warn'],
      ])
    }
    const scripted = await wired({
      ...SCRIPT,
      'lefthook.yml':
        FULL.slice(0, FULL.indexOf('pre-push:')) +
        'pre-push:\n  jobs:\n    - script: secrets.sh\n      runner: sh\n',
    })
    expect(await hooksCheck.inspect(ctxFor(scripted))).toEqual([])
  })

  it('install moves only the pre-push block it wrote to a script', async () => {
    const finding = { id: 'hooks', subject: 'pre-push:skippable' }
    const written = await wired({
      'lefthook.yml': commandScan(PRE_PUSH_SECRET_SCAN),
    })
    await applyPlanned(written, [finding])
    expect(await hooksCheck.inspect(ctxFor(written))).toEqual([])
    const own = await wired({
      'lefthook.yml': `${commandScan(PRE_PUSH_SECRET_SCAN)}    test:\n      run: pnpm test\n`,
    })
    expect(await planHook(ctxFor(own), finding)).toBe(null)
    const taken = await wired({
      'lefthook.yml': commandScan(PRE_PUSH_SECRET_SCAN),
      [PRE_PUSH_SECRET_SCRIPT_PATH]: 'echo mine\n',
    })
    expect(await planHook(ctxFor(taken), finding)).toBe(null)
  })

  it('install moves the scan earlier releases wrote', async () => {
    const run =
      'gitleaks git --no-banner --redact --log-opts="HEAD --branches --not --remotes=origin"'
    const repo = await wired({ 'lefthook.yml': commandScan(run) })
    await applyPlanned(repo, [{ id: 'hooks', subject: 'pre-push:skippable' }])
    expect(await hooksCheck.inspect(ctxFor(repo))).toEqual([])
  })

  it('install writes no script where lefthook reads another source_dir', async () => {
    const plan = async (text, subject) =>
      planHook(ctxFor(await wired({ 'lefthook.yml': text })), {
        id: 'hooks',
        subject,
        severity: 'error',
      })
    const other = 'source_dir: hooks\n'
    const scan = commandScan(PRE_PUSH_SECRET_SCAN)
    expect(await plan(other + scan, 'pre-push:skippable')).toBeNull()
    expect(await plan(other, 'pre-push')).toBeNull()
    expect(await plan('source_dir: ./.lefthook/\n', 'pre-push')).toHaveLength(3)
  })

  it('names a declared script that does not exist, and install writes its own', async () => {
    const repo = await wired({ 'lefthook.yml': FULL })
    const findings = await hooksCheck.inspect(ctxFor(repo))
    expect(brief(findings)).toEqual([['pre-push:script', 'error']])
    expect(findings[0].actual).toContain(PRE_PUSH_SECRET_SCRIPT_PATH)
    await applyPlanned(repo, findings)
    expect(await hooksCheck.inspect(ctxFor(repo))).toEqual([])

    const own = await wired({
      'lefthook.yml': FULL.replace('secrets.sh', 'mine.sh'),
    })
    const [finding] = await hooksCheck.inspect(ctxFor(own))
    expect(finding.subject).toBe('pre-push:script')
    expect(await planHook(ctxFor(own), finding)).toBeNull()

    const local = await wired({
      'lefthook.yml': FULL,
      '.lefthook-local/pre-push/secrets.sh': 'gitleaks git --log-opts=a..b\n',
    })
    expect(await hooksCheck.inspect(ctxFor(local))).toEqual([])
  })

  it('the scan covers a commit only a tag reaches', async () => {
    const repo = await wired({})
    const git = (...args) =>
      execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim()
    git('update-ref', 'refs/remotes/origin/main', 'HEAD')
    const tree = git('write-tree')
    const identity = ['-c', 'user.name=t', '-c', 'user.email=t@example.com']
    const commit = git(...identity, 'commit-tree', tree, '-m', 'only tagged')
    git('tag', 'v1', commit)
    const [, range] = /--log-opts="([^"]+)"/.exec(PRE_PUSH_SECRET_SCAN)
    expect(git('rev-list', ...range.split(' '))).toBe(commit)
  })

  it('install leaves a hook the project wrote alone', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{ "packageManager": "pnpm@12.28.0" }',
      'lefthook.yml': 'commit-msg:\n  skip: true\n',
    })
    const finding = { id: 'hooks', subject: 'commit-msg', severity: 'error' }
    expect(await planHook(ctxFor(repo), finding)).toBe(null)
  })

  const husky = async (preCommit) => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
      '.husky/pre-commit': preCommit,
      '.husky/commit-msg': 'npx commitlint --edit "$1"\n',
      '.husky/pre-push': 'gitleaks git --log-opts=origin/main..HEAD\n',
    })
    execFileSync('git', ['config', 'core.hooksPath', '.husky/_'], { cwd: repo })
    await mkdir(join(repo, '.husky/_'))
    for (const hook of ['pre-commit', 'commit-msg', 'pre-push']) {
      const stub = '#!/usr/bin/env sh\n. "$(dirname "$0")/h"\n'
      await writeFile(join(repo, '.husky/_', hook), stub, { mode: 0o755 })
    }
    return hooksCheck.inspect(ctxFor(repo))
  }

  it('reads the hooks Husky 9 calls, not its stubs', async () => {
    expect(await husky('npx eslint .\n')).toEqual([])
    expect(brief(await husky(''))).toEqual([['pre-commit', 'error']])
  })

  const wired = async (files) => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
      ...files,
    })
    for (const hook of ['pre-commit', 'commit-msg', 'pre-push']) {
      await installHook(join(repo, '.git/hooks'), hook)
    }
    return repo
  }
  const staged = FULL.replace('pnpm lint:staged', 'npx lint-staged').replace(
    'prettier --check {staged_files}',
    'echo ok',
  )

  it('follows lint-staged to the tools of its config', async () => {
    const own = (commands) =>
      JSON.stringify({ 'lint-staged': { '*.ts': commands } })
    const inspect = async (commands) =>
      hooksCheck.inspect(
        ctxFor(
          await wired({
            'package.json': own(commands),
            ...SCRIPT,
            'lefthook.yml': staged,
          }),
        ),
      )
    expect(await inspect(['eslint --fix', 'prettier --write'])).toEqual([])
    expect(brief(await inspect('sort-lines'))).toEqual([
      ['pre-commit', 'error'],
    ])
  })

  it.each([
    [
      'a lefthook script',
      'pre-commit:\n  scripts:\n    check.sh:\n      runner: sh\n',
    ],
    ['a remote config', 'remotes:\n  - git_url: https://example.com/hooks\n'],
    ['extends ../base.yml', 'extends: [../base.yml]\n'],
  ])('%s is not read, so it cannot tell', async (unread, text) => {
    const rest = FULL.slice(FULL.indexOf('commit-msg:'))
    const repo = await wired({
      ...SCRIPT,
      '.lefthook/pre-commit/check.sh': './tools/check\n',
      'lefthook.yml': `${text}${rest}`,
    })
    const findings = await hooksCheck.inspect(ctxFor(repo))
    expect(findings).toMatchObject([
      { subject: 'pre-commit', level: 'warn', status: 'unknown' },
    ])
    expect(findings[0].actual).toContain(`${unread} is not read`)
    expect(await planHook(ctxFor(repo), findings[0])).toBeNull()
  })

  it('counts the hooks of an extended file, and install leaves them', async () => {
    const repo = await wired({
      ...SCRIPT,
      'lefthook.yml': 'extends: [cfg/base.yml]\n',
      'cfg/base.yml': FULL,
    })
    expect(await hooksCheck.inspect(ctxFor(repo))).toEqual([])
    const finding = { id: 'hooks', subject: 'commit-msg', severity: 'error' }
    expect(await planHook(ctxFor(repo), finding)).toBeNull()
  })

  it('plans no lefthook install where core.hooksPath is set', async () => {
    const repo = await gitRepo(join(await base(), 'repo'), {
      'package.json': '{}',
      ...SCRIPT,
      'lefthook.yml': FULL,
    })
    execFileSync('git', ['config', 'core.hooksPath', 'hooks'], { cwd: repo })
    const [finding] = await hooksCheck.inspect(ctxFor(repo))
    expect(finding.detail).toContain('git config --unset core.hooksPath')
    expect(await planHook(ctxFor(repo), finding)).toBeNull()
  })

  it('reports a cargo-baseline without the commands the hooks run', async () => {
    const home = await base()
    vi.stubEnv('CARGO_HOME', home)
    const repo = await wired({
      ...SCRIPT,
      'lefthook.yml': FULL.replace(
        'pnpm lint:staged',
        'cargo baseline affected src-tauri',
      ),
    })
    const installed = async (version) => {
      const installs = { [`cargo-baseline ${version} (path+file:///x)`]: {} }
      await writeFile(join(home, '.crates2.json'), JSON.stringify({ installs }))
      return hooksCheck.inspect(ctxFor(repo))
    }
    expect(await hooksCheck.inspect(ctxFor(repo))).toEqual([])
    const [finding] = await installed('0.1.0')
    expect(finding).toMatchObject({ subject: 'cargo-baseline', level: 'warn' })
    expect(finding.detail).toContain('--tag cargo-baseline-v0.2.0')
    expect(await planHook(ctxFor(repo), finding)).toBeNull()
    expect(await installed('0.2.0')).toEqual([])
    vi.unstubAllEnvs()
  })
})
