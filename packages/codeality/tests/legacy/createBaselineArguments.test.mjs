import { spawnSync } from 'node:child_process'
import { mkdtemp, readdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { gitRepo } from '../gitRepo.mjs'

const main = fileURLToPath(
  new URL('../../src/legacy/createBaselineMain.mjs', import.meta.url),
)
const run = (...args) =>
  spawnSync(process.execPath, [main, ...args], { encoding: 'utf8' })
const runIn = (cwd, ...args) =>
  spawnSync(process.execPath, [main, ...args], { cwd, encoding: 'utf8' })

describe('create-baseline arguments', () => {
  it('exits 2 and names an argument it does not know', () => {
    const { status, stderr } = run('--chek')
    expect(status).toBe(2)
    expect(stderr).toContain('unknown argument --chek')
  })

  it.each([
    ['--write', 'package-lock.json'],
    ['--fix', 'yarn.lock'],
    ['--write', 'bun.lock'],
  ])('refuses %s beside %s and writes nothing', async (flag, lockfile) => {
    const root = await gitRepo(
      await mkdtemp(join(tmpdir(), 'codeality-create-')),
      { 'package.json': '{}', [lockfile]: '', 'app/package.json': '{}' },
    )
    const member = join(root, 'app')
    const { status, stderr } = runIn(member, flag)
    expect(status).toBe(2)
    expect(stderr).toContain('is written for pnpm')
    expect(await readdir(member)).toEqual(['package.json'])
    expect(await readFile(join(member, 'package.json'), 'utf8')).toBe('{}')
  })

  it('writes into a package.json saved with a byte order mark', async () => {
    const root = await gitRepo(
      await mkdtemp(join(tmpdir(), 'codeality-create-')),
      { 'package.json': '\uFEFF{}\n' },
    )
    expect(runIn(root, '--write').status).toBe(0)
    const written = await readFile(join(root, 'package.json'), 'utf8')
    expect(JSON.parse(written).scripts['check:ci']).toBeDefined()
  })
})
