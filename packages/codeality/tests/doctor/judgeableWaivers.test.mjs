import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { doctorRepository } from '../../src/doctor/doctorRepository.mjs'
import { judgeableWaivers } from '../../src/doctor/judgeableWaivers.mjs'
import { gitRepo } from '../gitRepo.mjs'

const directories = []
afterEach(async () => {
  for (const directory of directories.splice(0)) {
    await rm(directory, { recursive: true, force: true })
  }
})

const unused = async (exceptions, focus) => {
  const directory = await mkdtemp(join(tmpdir(), 'codeality-waivers-'))
  directories.push(directory)
  const root = await gitRepo(join(directory, 'app'), {
    'packages/a/package.json': '{ "name": "a" }',
    'packages/b/package.json': '{ "name": "b" }',
    'baseline.exceptions.json': JSON.stringify(
      Object.fromEntries(exceptions.map(({ id, ...entry }) => [id, entry])),
    ),
  })
  const { findings } = await doctorRepository(
    { root, name: 'app' },
    {
      catalogs: {},
      today: '2026-12-23',
      focus: focus && [join(root, focus)],
      lookup: async () => ({}),
    },
  )
  return findings
    .filter((finding) => finding.id === 'exceptions:unused')
    .map((finding) => finding.subject)
}

const waiver = (id, scope = {}) => ({ id, ...scope, reason: 'on purpose' })

describe('unused waivers of a run', () => {
  it.each([
    ['coverage', 'npm:coverage-thresholds'],
    ['version:vitest', 'npm:version-ranges'],
    ['py-lock', 'python:conformance'],
    ['gate:knip', 'ci:gates'],
  ])('leaves %s while %s is blocked', (id, owner) => {
    const run = (status) =>
      judgeableWaivers([waiver(id)], {
        findings: [{ id: owner, status }],
        skippedIds: [],
        projectPaths: [],
        narrowed: false,
      })
    expect(run('blocked')).toEqual([])
    expect(run('open')).toHaveLength(1)
  })

  it('leaves waivers that reach outside the inspected path', async () => {
    const exceptions = [
      waiver('npm:config', { project: 'packages/b' }),
      waiver('gate:nothing'),
    ]
    expect(await unused(exceptions, 'packages/a')).toEqual([])
  })

  it('leaves a waiver for a check that runs on demand', async () => {
    expect(await unused([waiver('workflow:zizmor')])).toEqual([])
  })

  it('still reports a waiver that nothing matches', async () => {
    expect(
      await unused([waiver('gate:nothing', { project: 'packages/a' })]),
    ).toEqual(['gate:nothing'])
    expect(
      await unused(
        [waiver('gate:nothing', { project: 'packages/a' })],
        'packages/a',
      ),
    ).toEqual(['gate:nothing'])
  })
})
