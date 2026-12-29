import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { installCommand } from '../../src/ship/installCommand.mjs'
import { shipFixture } from './shipFixture.mjs'

describe('codeality ship', { timeout: 30_000 }, () => {
  it('publishes every pending commit in one push from a clean checkout', async () => {
    const repo = await shipFixture()
    await repo.commit('one')
    const last = await repo.commit('two')
    await writeFile(join(repo.root, 'a.txt'), 'uncommitted\n')
    const { code, text } = await repo.ship('--live', repo.live)
    expect(text).toContain(`live: ${last.slice(0, 9)}`)
    expect(code).toBe(0)
    expect(repo.remote()).toBe(last)
    // One line: one push, and `git status` was empty where the hook ran.
    expect(await repo.pushes()).toMatch(/^push .*\/codeality\/ship\/repo-\w+$/)
    expect(await repo.checkouts()).toEqual([])
    const next = await repo.commit('three')
    expect((await repo.ship()).code).toBe(0)
    expect(repo.remote()).toBe(next)
  })

  it('two publishes at once make one push', async () => {
    const repo = await shipFixture()
    const last = await repo.commit('one')
    const runs = await Promise.all([repo.ship(), repo.ship()])
    expect(runs.map((run) => run.code)).toEqual([0, 0])
    expect(runs.map((run) => run.text).join('')).toContain(
      `${last.slice(0, 9)} is already on origin/main`,
    )
    expect((await repo.pushes()).split('\n')).toHaveLength(1)
  })

  it('installing in the checkout leaves the shared hooks alone', async () => {
    const repo = await shipFixture()
    const manifest = {
      name: 'repo',
      version: '1.0.0',
      // What `lefthook install` does: write where git says the hooks are.
      scripts: {
        prepare: 'echo broken > "$(git rev-parse --git-path hooks)/pre-push"',
      },
    }
    await repo.commit('package.json', JSON.stringify(manifest))
    const lock = { ...manifest, lockfileVersion: 3, packages: { '': manifest } }
    await repo.commit('package-lock.json', JSON.stringify(lock))
    const { code, text } = await repo.ship()
    expect(text).toContain('published')
    expect(code).toBe(0)
    expect(await repo.pushes()).toContain('push ')
  })

  it('a repository the pre-push hook creates is not the published one', async () => {
    const repo = await shipFixture()
    const last = await repo.commit('one')
    await repo.hook(
      'cd "$(mktemp -d)" && git init -q --bare && git config a.b c',
    )
    expect((await repo.ship()).code).toBe(0)
    expect(repo.remote()).toBe(last)
    expect(repo.git('config', 'core.bare')).toBe('false')
    expect(repo.git('config', '--default', 'unset', 'a.b')).toBe('unset')
  })

  it('publishes nothing when the pre-push hook refuses', async () => {
    const repo = await shipFixture()
    const before = repo.remote()
    await repo.commit('one')
    await repo.hook('exit 1')
    expect((await repo.ship()).code).toBe(1)
    expect(repo.remote()).toBe(before)
    expect(await repo.checkouts()).toEqual([])
    expect(repo.git('worktree', 'list').split('\n')).toHaveLength(1)
  })

  it('pushes once more when the connection drops', async () => {
    const repo = await shipFixture()
    const last = await repo.commit('one')
    await repo.dropPushes(1)
    const { code, text } = await repo.ship()
    expect(text).toContain('pushing once more')
    expect(code).toBe(0)
    expect(repo.remote()).toBe(last)
  })

  it('stops after the second dropped push', async () => {
    const repo = await shipFixture()
    const before = repo.remote()
    await repo.commit('one')
    await repo.dropPushes(2)
    const { code, text } = await repo.ship()
    expect(text).toContain('failed (SIGPIPE)')
    expect(code).toBe(1)
    expect(repo.remote()).toBe(before)
  })

  it('runs the hook of the clone when the checkout has none', async () => {
    const repo = await shipFixture()
    const before = repo.remote()
    // What Husky does when its `prepare` skips CI: hooks that are not tracked.
    await mkdir(join(repo.root, '.husky/_'), { recursive: true })
    await writeFile(
      join(repo.root, '.husky/_/pre-push'),
      '#!/bin/sh\necho "gate in $PWD"\nexit 1\n',
      { mode: 0o755 },
    )
    repo.git('config', 'core.hooksPath', '.husky/_')
    await repo.commit('one')
    const { code, text } = await repo.ship()
    expect(text).toMatch(/gate in .*\/codeality\/ship\/repo-/)
    expect(code).toBe(1)
    expect(repo.remote()).toBe(before)
  })

  it('refuses when the lefthook hook finds no lefthook', async () => {
    const repo = await shipFixture()
    const before = repo.remote()
    await repo.commit('one')
    await repo.hook(
      `call() {\n  if false; then :\n  else\n    echo "Can't find lefthook in PATH"\n  fi\n}\ncall`,
    )
    const { code, text } = await repo.ship()
    expect(text).toContain("Can't find lefthook in PATH")
    expect(code).toBe(1)
    expect(repo.remote()).toBe(before)
  })

  it('leaves the record of a worktree whose folder is away', async () => {
    const repo = await shipFixture()
    const other = `${repo.root}-other`
    repo.git('worktree', 'add', '-q', '--detach', other)
    await rename(other, `${other}-away`)
    await repo.commit('one')
    expect((await repo.ship()).code).toBe(0)
    await rename(`${other}-away`, other)
    expect(repo.git('-C', other, 'status', '--porcelain')).toBe('')
    expect(repo.git('worktree', 'list').split('\n')).toHaveLength(2)
  })

  it('replaces the record a killed run left without its folder', async () => {
    const repo = await shipFixture()
    await repo.hook('echo "tree $PWD"; exit 1')
    await repo.commit('one')
    const tree = /^tree (.+)$/m.exec((await repo.ship()).text)[1]
    repo.git('worktree', 'add', '-q', '--detach', tree)
    await rm(tree, { recursive: true })
    await repo.hook('exit 0')
    expect((await repo.ship()).code).toBe(0)
    expect(repo.git('worktree', 'list').split('\n')).toHaveLength(1)
  })

  it('refuses a diverged checkout and a feature branch', async () => {
    const repo = await shipFixture()
    const other = await repo.commit('theirs')
    repo.git('push', '-q', 'origin', 'main')
    repo.git('reset', '-q', '--hard', 'HEAD~1')
    await repo.commit('ours')
    const diverged = await repo.ship()
    expect(diverged.code).toBe(1)
    expect(diverged.text).toContain('git pull --rebase')
    repo.git('checkout', '-q', '-b', 'feature', other)
    await repo.commit('wip')
    const feature = await repo.ship()
    expect(feature.code).toBe(1)
    expect(feature.text).toContain('on branch feature')
    expect(repo.remote()).toBe(other)
  })

  it('fails when production never runs the commit', async () => {
    const repo = await shipFixture()
    const last = await repo.commit('one')
    const { code, text } = await repo.ship('--live', 'echo unavailable')
    expect(code).toBe(1)
    expect(text).toContain('publishing anyway')
    expect(text).toContain('NOT live')
    expect(repo.remote()).toBe(last)
  })

  it('an invalid invocation publishes nothing', async () => {
    const repo = await shipFixture()
    const before = repo.remote()
    await repo.commit('one')
    for (const args of [['--help'], ['--live'], ['--live', 'x', 'y']]) {
      expect((await repo.ship(...args)).code).toBe(2)
    }
    expect(repo.remote()).toBe(before)
  })

  it('installs from the lockfile, only where there is a manager', () => {
    expect(installCommand('npm')).toContain('ci')
    expect(installCommand(null)).toBeNull()
  })
})
