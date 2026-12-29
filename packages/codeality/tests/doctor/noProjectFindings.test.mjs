import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { runInProcess } from '../cli/runInProcess.mjs'
import { gitRepo } from '../gitRepo.mjs'

let directory
afterEach(() => rm(directory, { recursive: true, force: true }))

describe('a repository with no supported project', () => {
  it('says so, in text and in JSON', async () => {
    directory = await mkdtemp(join(tmpdir(), 'codeality-none-'))
    const root = await gitRepo(join(directory, 'app'), { 'README.md': '' })
    const text = await runInProcess([root, '--offline'])
    expect(text.stdout).toContain('project found, so no project check ran')
    const json = await runInProcess([root, '--offline', '--json'])
    expect(json.stdout).toContain('"id":"projects:none"')
    expect(json.code).toBe(0)
  })
})
