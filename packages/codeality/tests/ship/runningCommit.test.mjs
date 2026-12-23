import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, realpath, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { describe, expect, it } from 'vitest'

import { shipFixture } from './shipFixture.mjs'

const script = fileURLToPath(
  new URL('../../src/ship/running-commit.sh', import.meta.url),
)
const OLD = 'a'.repeat(40)
const NEW = 'b'.repeat(40)

// An app with one directory per release, a `current` link to the new one, and a
// /proc with the given processes as `[command, directory they started in]`.
async function appWith(processes, { oldCommit = OLD, newCommit = NEW } = {}) {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'cq-running-')))
  const app = join(base, 'shop')
  const proc = join(base, 'proc')
  for (const [name, commit] of [
    ['old', oldCommit],
    ['new', newCommit],
  ]) {
    await mkdir(join(app, 'releases', name, 'apps/web'), { recursive: true })
    await writeFile(join(app, 'releases', name, 'REVISION'), `${commit}\n`)
  }
  await symlink('releases/new', join(app, 'current'))
  for (const [index, [command, cwd]] of processes.entries()) {
    const dir = join(proc, String(index + 9_000_000))
    await mkdir(dir, { recursive: true })
    await writeFile(join(dir, 'cmdline'), command.replaceAll(' ', '\0'))
    if (cwd) await symlink(join(app, cwd), join(dir, 'cwd'))
  }
  return { app, proc }
}

async function run({ app, proc }, text = 'server.js') {
  const env = { ...process.env, RUNNING_COMMIT_PROC: proc }
  try {
    const { stdout } = await promisify(execFile)('sh', [script, app, text], {
      env,
    })
    return { code: 0, stdout }
  } catch ({ code, stdout, stderr }) {
    return { code, stdout, stderr }
  }
}

describe('running-commit.sh', () => {
  it('prints the commit every process of the app runs', async () => {
    const app = await appWith([
      ['node server.js', 'releases/new'],
      ['node server.js --worker', 'releases/new/apps/web'],
      ['node other.js', 'releases/old'],
      ['node server.js', '../elsewhere'],
    ])
    expect(await run(app)).toEqual({ code: 0, stdout: `${NEW}\n` })
  })

  it.each([
    [
      'an old process beside a new one',
      [
        ['node server.js', 'releases/old'],
        ['node server.js', 'releases/new'],
      ],
      'another one runs',
    ],
    [
      'a removed release',
      [
        ['node server.js', 'releases/new'],
        ['node server.js', 'releases/gone (deleted)'],
      ],
      'removed release',
    ],
    [
      'a directory it cannot read',
      [
        ['node server.js', 'releases/new'],
        ['node server.js', null],
      ],
      'run this as its user',
    ],
    ['a directory with no commit', [['node server.js', 'shared']], 'no commit'],
    ['no process', [['node other.js', 'releases/new']], 'no process with'],
  ])('prints no commit with %s', async (_, processes, message) => {
    const { code, stdout, stderr } = await run(await appWith(processes))
    expect({ code, stdout }).toEqual({ code: 1, stdout: '' })
    expect(stderr).toContain(message)
  })

  it.each([
    ['is not live while the old process runs', 'releases/old', 1, 'NOT live'],
    ['is live once the new process runs', 'releases/new', 0, 'live: '],
  ])('a shipped commit %s', { timeout: 30_000 }, async (_, cwd, code, text) => {
    const repo = await shipFixture()
    const oldCommit = repo.git('rev-parse', 'HEAD')
    const newCommit = await repo.commit('one')
    const { app, proc } = await appWith([['node server.js', cwd]], {
      oldCommit,
      newCommit,
    })
    const shipped = await repo.ship(
      '--live',
      `RUNNING_COMMIT_PROC='${proc}' sh '${script}' '${app}' server.js`,
    )
    expect(shipped.code).toBe(code)
    expect(shipped.text).toContain(text)
  })
})
