import { describe, expect, it } from 'vitest'

import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { zizmorCheck } from '../../../src/checks/workflows/zizmorCheck.mjs'
import { doctorRepository } from '../../../src/doctor/doctorRepository.mjs'
import { gitRepo } from '../../gitRepo.mjs'

const location = (kind, row) => ({
  symbolic: {
    key: { Local: { verbatim_path: '.github/workflows/ci.yml' } },
    kind,
  },
  concrete: { location: { start_point: { row } } },
})
const REPORT = JSON.stringify([
  {
    ident: 'unpinned-uses',
    desc: 'unpinned action reference',
    url: 'https://docs.zizmor.sh/audits/#unpinned-uses',
    locations: [location('Hidden', 1), location('Primary', 6)],
  },
])
const repository = async (files) =>
  gitRepo(join(await mkdtemp(join(tmpdir(), 'cq-zizmor-')), 'app'), files)
const WORKFLOW = { '.github/workflows/ci.yml': 'on: push\njobs: {}\n' }

describe('workflow:zizmor', () => {
  it('reports each finding at its line, at high severity only', async () => {
    const calls = []
    const check = zizmorCheck(async (...args) => {
      calls.push(args)
      return { stdout: REPORT }
    })
    const root = await repository(WORKFLOW)
    const findings = await check.inspect({ repo: { root } })
    expect(findings).toHaveLength(1)
    expect(findings[0]).toMatchObject({
      level: 'error',
      subject: 'unpinned-uses .github/workflows/ci.yml:7',
      evidence: [{ path: '.github/workflows/ci.yml', line: 7 }],
    })
    expect(calls[0][0]).toBe('uvx')
    expect(calls[0][1]).toEqual(
      expect.arrayContaining(['--min-severity=high', '--strict-collection']),
    )
  })

  it('does not run the tool without a workflow, and fails without the tool', async () => {
    const check = zizmorCheck(async () => {
      throw new Error('spawn uvx ENOENT')
    })
    const bare = await repository({ 'README.md': '' })
    expect(await check.inspect({ repo: { root: bare } })).toEqual([])
    const root = await repository(WORKFLOW)
    await expect(check.inspect({ repo: { root } })).rejects.toThrow('ENOENT')
  })

  it('stays out of a normal run and of --only repo', async () => {
    const root = await repository(WORKFLOW)
    for (const only of [undefined, 'repo']) {
      const { findings } = await doctorRepository(
        { root, name: 'app' },
        { catalogs: {}, today: '2026-12-23', only, lookup: async () => ({}) },
      )
      const ids = findings.map(({ id }) => id)
      expect(ids).toContain('workflow:permissions')
      expect(ids).not.toContain('workflow:zizmor')
    }
  })
})
