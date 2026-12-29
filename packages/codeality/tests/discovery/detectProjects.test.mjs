import { mkdtemp, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { detectProjects } from '../../src/discovery/detectProjects.mjs'
import { gitRepo } from '../gitRepo.mjs'

const json = (value) => JSON.stringify(value)

describe('detectProjects', () => {
  it('finds every ecosystem, folds workspace members into their root', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-proj-')))
    const repo = await gitRepo(join(base, 'repo'), {
      'package.json': json({ workspaces: ['apps/*'] }),
      'apps/web/package.json': json({
        devDependencies: { '@syntopica/eslint-config': '^0.10.0' },
      }),
      'tools/py/pyproject.toml':
        '[dependency-groups]\nquality = ["syntopica-codeality-py==0.3.0"]\n',
      'svc/go.mod': 'module example.com/svc\n',
      'app/pubspec.yaml':
        'name: app\ndev_dependencies:\n  codeality_lints: ^0.1.0\n',
      'src-tauri/Cargo.toml': '[package]\nname = "app"\n',
      'src-tauri/baseline.toml': '',
      'mac/Package.swift': '// swift-tools-version:5.9\n',
      'node_modules/x/package.json': json({}),
      'nested/.git/HEAD': 'ref: refs/heads/main\n',
      'nested/package.json': json({}),
      'worker/package.json': json({ type: 'module' }),
    })

    expect(await detectProjects(repo)).toEqual([
      { path: '.', ecosystem: 'npm', adopted: true },
      { path: 'app', ecosystem: 'dart', adopted: true },
      { path: 'mac', ecosystem: 'swift', adopted: false },
      { path: 'src-tauri', ecosystem: 'rust', adopted: true },
      { path: 'svc', ecosystem: 'go', adopted: false },
      { path: 'tools/py', ecosystem: 'python', adopted: true },
    ])
  })

  it('a bare workspace root is a project, not a module marker', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-proj-')))
    const member = { 'apps/web/package.json': json({ name: 'web' }) }
    const npm = [{ path: '.', ecosystem: 'npm', adopted: false }]
    const pnpm = await gitRepo(join(base, 'pnpm'), {
      ...member,
      'package.json': json({ type: 'module', private: true }),
      'pnpm-workspace.yaml': 'packages:\n  - apps/*\n',
    })
    expect(await detectProjects(pnpm)).toEqual(npm)
    const bare = await gitRepo(join(base, 'bare'), {
      'package.json': json({ private: true }),
    })
    expect(await detectProjects(bare)).toEqual(npm)
  })

  it('a repository with only a pyproject.toml is one python project', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-proj-')))
    const repo = await gitRepo(join(base, 'repo'), {
      'pyproject.toml': '[project]\nname = "x"\n',
    })
    expect(await detectProjects(repo)).toEqual([
      { path: '.', ecosystem: 'python', adopted: false },
    ])
  })

  it('a baseline tool is not a consumer of itself', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-proj-')))
    const repo = await gitRepo(join(base, 'repo'), {
      'py/pyproject.toml': '[project]\nname = "syntopica-codeality-py"\n',
    })
    expect(await detectProjects(repo)).toEqual([])
  })

  it('a Cargo workspace whose only members are baseline tools is the tool', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-proj-')))
    const repo = await gitRepo(join(base, 'repo'), {
      'Cargo.toml':
        '[workspace]\nresolver = "3"\nmembers = ["packages/cargo-baseline"]\n',
      'packages/cargo-baseline/Cargo.toml':
        '[package]\nname = "cargo-baseline"\nversion = "0.2.0"\n',
    })
    expect(await detectProjects(repo)).toEqual([])
  })

  it('a directory git ignores is build output, not a project', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-proj-')))
    const repo = await gitRepo(join(base, 'repo'), {
      '.gitignore': '/cpanel-build\n',
      'pyproject.toml': '[project]\nname = "x"\n',
      'cpanel-build/package.json': json({ name: 'built' }),
    })
    expect(await detectProjects(repo)).toEqual([
      { path: '.', ecosystem: 'python', adopted: false },
    ])
  })

  it('a codeality-swift.yaml without Package.swift is an adopted Swift project', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-proj-')))
    const repo = await gitRepo(join(base, 'repo'), {
      'codeality-swift.yaml': 'version: 1\n',
    })
    expect(await detectProjects(repo)).toEqual([
      { path: '.', ecosystem: 'swift', adopted: true },
    ])
  })

  it('leaves out the example of a Dart package, not other packages', async () => {
    const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-proj-')))
    const onParent = (name) =>
      `name: ${name}\ndependencies:\n  lib:\n    path: ../\n`
    const repo = await gitRepo(join(base, 'repo'), {
      'pubspec.yaml': 'name: lib\n',
      'example/pubspec.yaml': onParent('lib_example'),
      'tool/pubspec.yaml': onParent('tool'),
      'other/example/pubspec.yaml': 'name: standalone\n',
    })
    expect((await detectProjects(repo)).map(({ path }) => path)).toEqual([
      '.',
      'other/example',
      'tool',
    ])
  })
})
