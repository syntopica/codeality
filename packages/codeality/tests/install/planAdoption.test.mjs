import { execFileSync } from 'node:child_process'
import {
  access,
  mkdtemp,
  readFile,
  realpath,
  stat,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { parseSync } from 'oxc-parser'
import { describe, expect, it } from 'vitest'

import { planAdoption } from '../../src/install/planAdoption.mjs'
import { profileFor } from '../../src/install/profileFor.mjs'
import { runInstallInProcess } from '../cli/runInstallInProcess.mjs'
import { finding } from '../doctor/finding.mjs'
import { gitRepo } from '../gitRepo.mjs'
import { treeHash } from './treeHash.mjs'

const base = async () => realpath(await mkdtemp(join(tmpdir(), 'cq-adopt-')))
const json = (value) => `${JSON.stringify(value, null, 2)}\n`
const catalog = {
  '@syntopica/eslint-config': '^0.10.2',
  '@syntopica/tsconfig': '^0.3.2',
  knip: '^6.31.0',
  lefthook: '^2.1.10',
}
// What a command installs, without the ranges the templates set.
const names = (command) =>
  command.packages.map((spec) => spec.slice(0, spec.indexOf('@', 1))).sort()
const adopt = async (files, { project = '.', profile } = {}) => {
  const root = await gitRepo(join(await base(), 'plain'), files)
  const operations = await planAdoption(
    {
      repo: { root },
      project: { path: project, abs: join(root, project) },
      catalogs: {
        npm: catalog,
        'npm-optional': { '@syntopica/test-quality': '^0.8.2' },
      },
    },
    finding({ id: 'npm:adoption' }),
    { profile },
  )
  return {
    created: operations
      .filter((operation) => operation.edit?.type === 'create')
      .map((operation) => operation.path)
      .sort(),
    scripts: Object.fromEntries(
      operations
        .filter((operation) => operation.edit?.type === 'json-set')
        .map((operation) => [operation.edit.pointer[1], operation.edit.value]),
    ),
    commands: operations.filter((operation) => operation.kind === 'command'),
    operations,
  }
}

describe('profileFor', () => {
  it.each([
    [{ '@tauri-apps/api': '1', react: '1' }, 'tauri-app'],
    [{ nuxt: '1', vue: '1' }, 'nuxt-app'],
    [{ astro: '1' }, 'astro-site'],
    [{ '@nestjs/core': '1' }, 'nestjs-app'],
    [{ next: '1', react: '1' }, 'nextjs-app'],
    [{ vue: '1' }, 'vue-app'],
    [{ react: '1' }, 'vite-react-app'],
    [{}, 'ts-package'],
  ])('%j is adopted from %s', (deps, template) => {
    expect(profileFor(deps).template).toBe(template)
  })

  it('does not guess for a framework without a template or a bad override', () => {
    expect(profileFor({ '@tanstack/react-start': '1', react: '1' })).toEqual({
      candidates: ['vite-react-app', 'ts-package'],
    })
    expect(profileFor({}, 'nope').candidates).toContain('ts-package')
    expect(profileFor({ react: '1' }, 'ts-package')).toEqual({
      framework: 'vite-react',
      template: 'ts-package',
    })
  })
})

describe('planAdoption', () => {
  it('puts the server files of a Nuxt project in a program', async () => {
    const server = async (files) =>
      (
        await adopt({
          'package.json': json({ dependencies: { nuxt: '4' } }),
          ...files,
        })
      ).operations.find(({ path }) => path === 'server/tsconfig.json')?.edit
    const route = { 'server/api/a.get.ts': 'export default 1\n' }
    expect(JSON.parse((await server(route)).content)).toEqual({
      extends: '../.nuxt/tsconfig.server.json',
    })
    expect(
      await server({ ...route, 'server/tsconfig.json': '{}' }),
    ).toBeUndefined()
    expect(await server({})).toBeUndefined()
  })

  it('writes a Vitest config only when Vitest has none to read', async () => {
    const config = async (files, scripts) =>
      (
        await adopt({ 'package.json': json({ scripts }), ...files })
      ).operations.find(({ path }) => path === 'vitest.config.ts')?.edit.content
    const written = await config({})
    expect(written).toContain('autoUpdate: true')
    expect(written).toContain('@syntopica/test-quality/slow-tests')
    expect(await config({ 'vite.config.ts': '' })).toBeUndefined()
    expect(await config({}, { test: 'node --test' })).toBeUndefined()

    const nested = async (files) =>
      (
        await adopt(
          { 'package.json': '{}', 'apps/web/package.json': '{}', ...files },
          { project: 'apps/web' },
        )
      ).created.includes('apps/web/vitest.config.ts')
    expect(await nested({})).toBe(true)
    expect(await nested({ 'vitest.config.ts': '' })).toBe(false)
  })

  it('names the slow tests only where Vitest lists its default reporters', async () => {
    const written = async (vitest) =>
      (
        await adopt({ 'package.json': json({ devDependencies: { vitest } }) })
      ).operations.find(({ path }) => path === 'vitest.config.ts').edit.content
    expect(await written('^5.1.0')).toContain('slow-tests')
    const older = await written('^4.0.0')
    expect(older).toContain('autoUpdate: true')
    expect(older).not.toContain('reporters')
  })

  it('keeps the lockfile out of the format check it adds', async () => {
    const ignored = async (files) =>
      (await adopt({ 'package.json': '{}', ...files })).operations.find(
        ({ path }) => path === '.prettierignore',
      )?.edit
    expect(await ignored({ '.tadu/tadu.json': '{}' })).toEqual({
      type: 'create',
      content: 'dist/\ncoverage/\npnpm-lock.yaml\n.tadu/\n',
    })
    expect(await ignored({ '.prettierignore': 'dist/\n' })).toEqual({
      type: 'append',
      content: 'pnpm-lock.yaml\n',
    })
    expect(
      await ignored({ '.prettierignore': 'pnpm-lock.yaml\n' }),
    ).toBeUndefined()
  })

  it('plans the packages, configs, scripts, wiring and workflow of a bare project', async () => {
    const plan = await adopt({
      'package.json': json({
        name: 'x',
        devDependencies: { typescript: '^6' },
      }),
      'src/index.ts': 'export const a = 1\n',
    })
    expect(plan.created).toEqual([
      '.dependency-cruiser.cjs',
      '.github/dependabot.yml',
      '.github/workflows/ci.yml',
      '.lefthook/pre-push/secrets.sh',
      '.oxlintrc.json',
      '.prettierignore',
      'commitlint.config.mjs',
      'eslint.config.ts',
      'knip.config.ts',
      'lefthook.yml',
      'prettier.config.mjs',
      'tsconfig.json',
      'vitest.config.ts',
    ])
    expect(plan.scripts).toMatchObject({
      lint: 'eslint . --max-warnings 0 --cache --cache-strategy content --cache-location node_modules/.cache/eslint/',
      'format:check':
        'prettier --check . --cache --cache-location node_modules/.cache/prettier/.prettier-cache',
      test: 'vitest run --coverage',
      knip: 'knip',
      prepare: 'lefthook install',
    })
    expect(plan.scripts['type-check']).toBeDefined()
    expect(plan.scripts['test:audit']).toBe('codeality-test check')
    expect(plan.scripts['check:ci']).toContain('pnpm test:audit')
    expect(plan.commands.map(({ action }) => action)).toEqual(['add', 'hooks'])
    // Typescript is declared already; everything the created scripts and
    // configs run is not.
    expect(names(plan.commands[0])).toEqual([
      '@syntopica/eslint-config',
      '@syntopica/test-quality',
      '@syntopica/tsconfig',
      '@types/node',
      '@typescript/native',
      '@vitest/coverage-v8',
      '@vitest/eslint-plugin',
      'eslint',
      'eslint-import-resolver-typescript',
      'eslint-plugin-import',
      'eslint-plugin-regexp',
      'eslint-plugin-sonarjs',
      'eslint-plugin-testing-library',
      'eslint-plugin-unicorn',
      'globals',
      'knip',
      'lefthook',
      'prettier',
      'prettier-plugin-css-order',
      'prettier-plugin-organize-imports',
      'vitest',
    ])
  })

  it('replaces nothing the project already has', async () => {
    const plan = await adopt({
      'package.json': json({
        name: 'x',
        prettier: '@acme/prettier',
        scripts: { lint: 'eslint .' },
        devDependencies: { knip: '^6.0.0' },
      }),
      'eslint.config.js': 'export default []\n',
      'tsconfig.json': '{ "extends": "./.nuxt/tsconfig.json" }\n',
      '.commitlintrc.json': '{}\n',
      'knip.json': '{}\n',
      '.github/workflows/deploy.yml': 'on: push\n',
    })
    expect(plan.created).toEqual([
      '.dependency-cruiser.cjs',
      '.lefthook/pre-push/secrets.sh',
      '.oxlintrc.json',
      '.prettierignore',
      'lefthook.yml',
      'vitest.config.ts',
    ])
    expect(plan.scripts.lint).toBeUndefined()
    expect(plan.scripts.test).toBe('vitest run --coverage')
    // No ESLint, Prettier or tsconfig tools: those configs are its own.
    expect(names(plan.commands[0])).toEqual([
      '@syntopica/eslint-config',
      '@syntopica/test-quality',
      '@typescript/native',
      '@vitest/coverage-v8',
      'lefthook',
      'prettier',
      'typescript',
      'vitest',
    ])
  })

  it.each([
    ['.pre-commit-config.yaml', 'repos: []\n', {}],
    ['notes.md', '', { 'simple-git-hooks': { 'pre-commit': 'true' } }],
  ])(
    'plans no lefthook beside other git hooks: %s',
    async (name, text, own) => {
      const plan = await adopt({
        'package.json': json({ ...own }),
        [name]: text,
      })
      expect(plan.created).not.toContain('lefthook.yml')
      expect(plan.scripts.prepare).toBeUndefined()
      expect(plan.commands.map((command) => command.action)).toEqual(['add'])
      expect(names(plan.commands[0])).not.toContain('lefthook')
      const [manual] = plan.operations.filter(({ kind }) => kind === 'manual')
      expect(manual.text).toContain('install left the git hooks as they are')
    },
  )

  it('adds no suite audit where the tests run on something else', async () => {
    const plan = await adopt({
      'package.json': json({ name: 'x', scripts: { test: 'node --test' } }),
    })
    expect(plan.scripts['test:audit']).toBeUndefined()
    expect(plan.scripts['check:ci']).not.toContain('test:audit')
    expect(names(plan.commands[0])).not.toContain('@syntopica/test-quality')
    expect(names(plan.commands[0])).not.toContain('vitest')
  })

  it('writes a nested project under its own directory, and no workflow', async () => {
    const plan = await adopt(
      { 'apps/web/package.json': json({ name: 'web' }) },
      { project: 'apps/web' },
    )
    expect(plan.created).toContain('apps/web/eslint.config.ts')
    expect(plan.created).not.toContain('.github/workflows/ci.yml')
    // Hooks and commitlint belong to the repository root.
    expect(plan.created).not.toContain('apps/web/lefthook.yml')
    expect(plan.created).not.toContain('apps/web/commitlint.config.mjs')
    expect(plan.scripts.prepare).toBeUndefined()
    expect(plan.commands.map(({ action }) => action)).toEqual(['add'])
    expect(names(plan.commands[0])).not.toContain('lefthook')
    expect(
      plan.operations.every((operation) => operation.project === 'apps/web'),
    ).toBe(true)
  })

  it('creates the file a template config imports beside it', async () => {
    const plan = await adopt({
      'package.json': json({ dependencies: { next: '16', react: '19' } }),
    })
    expect(plan.created).toEqual(
      expect.arrayContaining(['eslint.config.ts', 'eslint.architecture.ts']),
    )
    const kept = await adopt({
      'package.json': json({ dependencies: { next: '16', react: '19' } }),
      'eslint.config.mjs': 'export default []\n',
    })
    expect(kept.created).not.toContain('eslint.architecture.ts')
  })

  it('leaves next typegen out below Next.js 15.5, which has no such command', async () => {
    const scripts = async (next) =>
      (
        await adopt({
          'package.json': json({ dependencies: { next, react: '19' } }),
          'app/page.tsx': 'export default () => null\n',
        })
      ).scripts
    const old = await scripts('^14.2.0')
    expect(old.lint).toMatch(/^eslint \. --max-warnings 0 /)
    expect(old['type-check']).not.toContain('typegen')
    expect(old['type-coverage']).toBe('baseline-type-coverage')
    expect((await scripts('^16.0.0'))['type-coverage']).toBe(
      'next typegen && baseline-type-coverage',
    )
  })

  it('lints the whole of a Next.js project, as its pre-commit hook does', async () => {
    const plan = await adopt({
      'package.json': json({ dependencies: { next: '16', react: '19' } }),
      'src/app/page.tsx': 'export default () => null\n',
    })
    expect(plan.scripts.lint).toBe(
      'next typegen && eslint . --max-warnings 0 --cache --cache-strategy content --cache-location node_modules/.cache/eslint/',
    )
  })

  it.each([
    ['vite-react-app', { react: '19' }],
    ['vue-app', { vue: '3' }],
    ['tauri-app', { '@tauri-apps/api': '2', react: '19' }],
    ['nuxt-app', { nuxt: '4', vue: '3' }],
  ])(
    'fits the Tailwind layer of %s to the project',
    async (_, dependencies) => {
      const config = ({ operations }) =>
        operations.find(({ path }) => path === 'eslint.config.ts').edit.content
      const manifest = { 'package.json': json({ dependencies }) }
      const plain = await adopt({ ...manifest, 'src/styles.css': 'a {}\n' })
      expect(config(plain)).not.toMatch(/tailwind|node:path/i)
      expect(config(plain)).toContain('createCodeQualityConfig(),\n')
      expect(names(plain.commands[0])).not.toContain(
        'eslint-plugin-tailwindcss',
      )
      expect(parseSync('eslint.config.ts', config(plain)).errors).toEqual([])

      const styled = await adopt({
        ...manifest,
        'ui/theme/site.css': '@import "tailwindcss" source("..");\n',
      })
      expect(config(styled)).toContain("cssConfigPath: './ui/theme/site.css'")
      expect(config(styled)).toContain("dirname, 'ui/theme/site.css')")
      expect(names(styled.commands[0])).toContain('eslint-plugin-tailwindcss')
    },
  )

  it.each(['lefthook.toml', '.lefthook.json', '.config/lefthook.yml'])(
    'does not shadow %s with a lefthook.yml',
    async (name) => {
      const plan = await adopt({ 'package.json': json({}), [name]: '{}\n' })
      expect(plan.created).not.toContain('lefthook.yml')
    },
  )

  it('asks for --profile instead of guessing a template', async () => {
    const files = {
      'package.json': json({
        dependencies: { '@tanstack/react-start': '1', react: '19' },
      }),
    }
    await expect(adopt(files)).rejects.toThrow(
      'ambiguous profile: vite-react-app, ts-package; pass --profile <template>',
    )
    const chosen = await adopt(files, { profile: 'vite-react-app' })
    expect(chosen.created).toContain('eslint.config.ts')
  })
})

describe('codeality install on an unadopted project', () => {
  it('plans the adoption as a dry run and applies it with --write', async () => {
    const repo = await gitRepo(join(await base(), 'bare'), {
      'package.json': json({ name: 'bare', packageManager: 'pnpm@10.0.0' }),
    })
    const before = await treeHash(repo)
    const dry = await runInstallInProcess([repo, '--offline'])
    expect(dry.code).toBe(1)
    expect(dry.stdout).toContain('create   eslint.config.ts  [npm:adoption]')
    expect(dry.stdout).toContain('edit     package.json: scripts.knip = "knip"')
    expect(await treeHash(repo)).toBe(before)

    const written = await runInstallInProcess([repo, '--offline', '--write'])
    expect(written.ran).toHaveLength(2)
    expect(written.ran[1][0]).toBe('pnpm exec lefthook install')
    const script = await stat(join(repo, '.lefthook/pre-push/secrets.sh'))
    expect(script.mode & 0o100).toBe(0o100)
    expect(written.ran[0][0]).toMatch(/^pnpm add -D --ignore-scripts /)
    expect(await readFile(join(repo, 'eslint.config.ts'), 'utf8')).toContain(
      '@syntopica/eslint-config',
    )
    expect(
      JSON.parse(await readFile(join(repo, 'package.json'), 'utf8')).scripts
        .knip,
    ).toBe('knip')
  })

  it('leaves an existing pre-commit hook in place and names it', async () => {
    const repo = await gitRepo(join(await base(), 'hooked'), {
      'package.json': json({ name: 'x', packageManager: 'pnpm@10.0.0' }),
    })
    const hook = join(repo, '.git/hooks/pre-commit')
    await writeFile(hook, '#!/bin/sh\nmake check\n', { mode: 0o755 })
    const written = await runInstallInProcess([repo, '--offline', '--write'])
    expect(written.stdout).toContain(
      'the pre-commit hook of this clone was not written by lefthook',
    )
    expect(written.ran).toHaveLength(1)
    expect(await readFile(hook, 'utf8')).toBe('#!/bin/sh\nmake check\n')
    await expect(access(join(repo, 'lefthook.yml'))).rejects.toThrow('ENOENT')
  })

  it('completes where core.hooksPath is set and names the step left', async () => {
    const repo = await gitRepo(join(await base(), 'husky'), {
      'package.json': json({ name: 'x', packageManager: 'pnpm@10.0.0' }),
      '.husky/pre-commit': 'make check\n',
    })
    execFileSync('git', ['config', 'core.hooksPath', '.husky/_'], { cwd: repo })
    const written = await runInstallInProcess([repo, '--offline', '--write'], {
      run: async (argv) =>
        argv.includes('lefthook')
          ? { code: 1, output: 'core.hooksPath is set' }
          : { code: 0, output: '' },
    })
    expect(written.code).not.toBe(3)
    expect(written.stdout).toContain('core.hooksPath is .husky/_')
    await access(join(repo, 'eslint.config.ts'))
  })

  it('reports an ambiguous framework as manual', async () => {
    const repo = await gitRepo(join(await base(), 'start'), {
      'package.json': json({
        dependencies: { '@tanstack/react-start': '1', react: '19' },
      }),
    })
    const { stdout } = await runInstallInProcess([repo, '--offline'])
    expect(stdout).toContain(
      'manual   .: ambiguous profile: vite-react-app, ts-package; pass --profile <template>  [npm:adoption]',
    )
  })
})
