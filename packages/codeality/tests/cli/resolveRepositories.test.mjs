import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { resolveRepositories } from '../../src/cli/resolveRepositories.mjs'
import { gitRepo } from '../gitRepo.mjs'

let directory
afterEach(() => rm(directory, { recursive: true, force: true }))

describe('resolveRepositories', () => {
  it('takes a file for the folder that holds it', async () => {
    directory = await realpath(
      await mkdtemp(join(tmpdir(), 'codeality-resolve-')),
    )
    const root = await gitRepo(join(directory, 'app'), { 'web/go.mod': '' })
    const { repos, error } = await resolveRepositories({
      cwd: root,
      paths: ['web/go.mod'],
    })
    expect(error).toBeUndefined()
    expect(repos).toMatchObject([{ root, focus: [join(root, 'web')] }])
  })

  it('says a path that is not there does not exist', async () => {
    directory = await mkdtemp(join(tmpdir(), 'codeality-resolve-'))
    const { error } = await resolveRepositories({
      cwd: directory,
      paths: ['no-such-folder'],
    })
    expect(error).toBe(`${join(directory, 'no-such-folder')} does not exist`)
  })
})
