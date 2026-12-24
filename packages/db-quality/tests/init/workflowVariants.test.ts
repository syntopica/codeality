import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { assetPath } from '@/assetPath.js'
import { initCommand } from '@/commands/initCommand.js'
import { planWorkflow } from '@/init/planWorkflow.js'
import { spawnRunner } from '@/tools/spawnRunner.js'
import { commandIoFor } from '@tests/commands/commandIoFor.js'

const relative = '.github/workflows/db-quality.yml'

const asset = readFileSync(assetPath('db-quality.yml'), 'utf8')

const prettierBin = join(
  dirname(createRequire(import.meta.url).resolve('prettier/package.json')),
  'bin/prettier.cjs',
)

const project = (files: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), 'dbq-'))
  mkdirSync(join(root, 'supabase'))
  mkdirSync(join(root, '.github/workflows'), { recursive: true })
  for (const [path, content] of Object.entries(files))
    writeFileSync(join(root, path), content)
  return root
}

const reindented = (text: string): string =>
  execFileSync(
    process.execPath,
    [prettierBin, '--parser', 'yaml', '--tab-width', '4', '--no-config'],
    { input: text, encoding: 'utf8' },
  )

const crlf = (text: string): string => text.replaceAll('\n', '\r\n')

describe('the workflow and the package manager', () => {
  it.each([
    ['package-lock.json', '{}', 'npm ci', 'npx --no -- codeality-db gate'],
    [
      'yarn.lock',
      '# yarn lockfile v1\n',
      'yarn install --frozen-lockfile',
      'yarn run codeality-db gate',
    ],
    [
      'yarn.lock',
      '\n__metadata:\n  version: 8\n',
      'yarn install --immutable',
      'yarn run codeality-db gate',
    ],
    [
      'bun.lock',
      '{}',
      'bun install --frozen-lockfile',
      'bun run codeality-db gate',
    ],
  ])('installs with the manager of %s', (lockfile, content, install, gate) => {
    const root = project({ [lockfile]: content })
    const plan = planWorkflow(root, false)
    const workflow = plan.content ?? ''
    expect(workflow).not.toContain('pnpm')
    expect(workflow).toContain(`      - run: ${install}\n`)
    expect(workflow).toContain(`      - run: ${gate}\n`)
    expect(workflow).toContain('supabase link --project-ref')
    expect(workflow).not.toMatch(/uses: \S+@(?![0-9a-f]{40} # v)/)
    writeFileSync(join(root, relative), workflow)
    expect(planWorkflow(root, false).detail).toBe('identical')
  })

  it('keeps the shipped pnpm workflow for a pnpm lockfile and without one', () => {
    expect(planWorkflow(project({}), false).content).toBe(asset)
    const root = project({ 'pnpm-lock.yaml': '', 'package-lock.json': '{}' })
    expect(planWorkflow(root, false).content).toBe(asset)
  })

  it('lets packageManager decide between two lockfiles', () => {
    const root = project({
      'pnpm-lock.yaml': '',
      'package-lock.json': '{}',
      'package.json': '{"packageManager":"npm@11.0.0"}',
    })
    expect(planWorkflow(root, false).content).toContain('- run: npm ci\n')
  })

  it('replaces the untouched pnpm workflow of an npm project', () => {
    const root = project({ 'package-lock.json': '{}', [relative]: asset })
    const plan = planWorkflow(root, false)
    expect(plan).toMatchObject({
      disposition: 'merge',
      detail: 'upgraded from the pnpm workflow',
    })
    expect(plan.content).toContain('- run: npm ci\n')
  })
})

describe('the workflow after a formatter or a checkout', () => {
  it.each([
    ['four spaces', reindented],
    ['CRLF', crlf],
  ])('is unchanged with %s, and an older one is upgraded', (_name, change) => {
    const current = project({ [relative]: change(asset) })
    expect(planWorkflow(current, false)).toMatchObject({
      disposition: 'unchanged',
      detail: 'identical but for its formatting',
    })
    const older = readFileSync(
      fileURLToPath(
        new URL('../fixtures/init/db-quality-0.9.1.yml', import.meta.url),
      ),
      'utf8',
    )
    expect(
      planWorkflow(project({ [relative]: change(older) }), false).detail,
    ).toBe('upgraded from the 0.9.1 workflow')
  })

  it.each([
    ['a step', 'run: pnpm install', 'run: pnpm install --offline'],
    ['a comment', '# owns the project.', '# owns our project.'],
    ['the nesting', '          persist-', '        persist-'],
  ])('is a conflict when %s was edited', (_name, from, to) => {
    const edited = crlf(asset.replace(from, to))
    expect(edited).not.toBe(crlf(asset))
    expect(
      planWorkflow(project({ [relative]: edited }), false).disposition,
    ).toBe('conflict')
  })

  it.each(['{"tabWidth":4}', '{"endOfLine":"crlf"}'])(
    'passes init --check right after init --apply with Prettier %s',
    (options) => {
      const root = project({ '.prettierrc.json': options })
      mkdirSync(join(root, 'node_modules/.bin'), { recursive: true })
      symlinkSync(prettierBin, join(root, 'node_modules/.bin/prettier'))
      const io = commandIoFor(root, spawnRunner)
      expect(initCommand(['--apply'], io)).toBe(0)
      expect(readFileSync(join(root, relative), 'utf8')).not.toBe(asset)
      expect(initCommand(['--check'], io)).toBe(0)
    },
  )
})

describe('the workflow in a workspace package', () => {
  it('is not written where GitHub never runs it, and says where it belongs', () => {
    const repository = mkdtempSync(join(tmpdir(), 'dbq-'))
    execFileSync('git', ['init', '-q'], { cwd: repository })
    mkdirSync(join(repository, 'apps/web/supabase'), { recursive: true })
    const link = join(mkdtempSync(join(tmpdir(), 'dbq-')), 'link')
    symlinkSync(repository, link)
    const io = commandIoFor(join(link, 'apps/web'), spawnRunner)
    expect(initCommand(['--apply'], io)).toBe(0)
    expect(existsSync(join(repository, 'apps/web/.github'))).toBe(false)
    expect(io.out.join('')).toMatch(
      /unchanged\s+\.github\/workflows\/db-quality\.yml\s+none: .* at the repository root; .* in apps\/web/,
    )
    expect(initCommand(['--check'], io)).toBe(0)
    mkdirSync(join(repository, 'supabase'))
    expect(planWorkflow(link, false).disposition).toBe('create')
  })

  it('names a workflow an earlier init left there as one to delete', () => {
    const repository = project({})
    execFileSync('git', ['init', '-q'], { cwd: repository })
    mkdirSync(join(repository, 'apps/web/.github/workflows'), {
      recursive: true,
    })
    writeFileSync(join(repository, 'apps/web', relative), asset)
    expect(planWorkflow(join(repository, 'apps/web'), false).detail).toMatch(
      /^this file never runs, delete it/,
    )
  })
})
