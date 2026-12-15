import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { beforeEach, describe, expect, it } from 'vitest'

import { loadExceptions } from '../src/conformance/loadExceptions.mjs'

let root

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'baseline-exceptions-'))
})

const write = (value) =>
  writeFile(join(root, 'baseline.exceptions.json'), JSON.stringify(value))

describe('loadExceptions', () => {
  it('is empty and silent when there is no file', async () => {
    const { waived, findings } = await loadExceptions(root, '2026-08-27')
    expect(waived.size).toBe(0)
    expect(findings).toEqual([])
  })

  it('honours a waiver that carries a reason', async () => {
    await write({ 'gate:knip': { reason: 'generated code' } })
    const { waived } = await loadExceptions(root, '2026-08-27')
    expect(waived.get('gate:knip').reason).toBe('generated code')
  })

  // A silent waiver and a missing gate look identical from outside, which is
  // the whole thing this file exists to prevent.
  it('rejects a waiver with no reason', async () => {
    await write({ 'gate:knip': {} })
    const { waived, findings } = await loadExceptions(root, '2026-08-27')
    expect(waived.size).toBe(0)
    expect(findings[0].message).toContain('no reason')
  })

  // The prose exceptions in TODO.md were never re-checked. An expiry is what
  // makes a waiver come back on its own.
  it('turns an expired waiver into a finding of its own', async () => {
    await write({
      'gate:dupes': { reason: 'pending refactor', expires: '2026-01-01' },
    })
    const { waived, findings } = await loadExceptions(root, '2026-08-27')
    expect(waived.size).toBe(0)
    expect(findings[0].message).toContain('expired on 2026-01-01')
  })

  it('keeps a waiver that has not expired yet', async () => {
    await write({ 'gate:dupes': { reason: 'r', expires: '2027-01-01' } })
    const { waived } = await loadExceptions(root, '2026-08-27')
    expect(waived.has('gate:dupes')).toBe(true)
  })

  it('rejects an expires that is not a real YYYY-MM-DD date', async () => {
    // As strings, '2026-9-1' sorts after '2026-08-27' and 20250101 is no
    // string at all: neither would ever expire.
    for (const expires of ['2026-9-1', '01/01/2025', 20250101, '2026-02-30']) {
      await write({ 'gate:dupes': { reason: 'r', expires } })
      const { waived, waivers, findings } = await loadExceptions(
        root,
        '2026-08-27',
      )
      expect(waived.size).toBe(0)
      expect(waivers).toEqual([])
      expect(findings).toEqual([
        expect.objectContaining({
          id: 'exceptions:gate:dupes',
          level: 'error',
          message: `waiver for \`gate:dupes\` has an invalid expires: ${JSON.stringify(expires)}`,
        }),
      ])
    }
  })

  it('reports an unparseable file rather than ignoring it', async () => {
    await writeFile(join(root, 'baseline.exceptions.json'), '{ not json')
    const { findings } = await loadExceptions(root, '2026-08-27')
    expect(findings[0].id).toBe('exceptions')
  })
})

describe('loadExceptions waivers list', () => {
  it('lists every waiver with its scope, accepting an array per id', async () => {
    await write({
      'gate:knip': { reason: 'broad' },
      'npm:libraries': [
        { reason: 'web pins knip', project: 'apps/web', subject: 'knip' },
        { reason: 'missing project key is fine' },
      ],
    })
    const { waivers, waived } = await loadExceptions(root, '2026-08-27')
    expect(waivers).toEqual([
      {
        id: 'gate:knip',
        reason: 'broad',
        expires: null,
        project: null,
        subject: null,
      },
      {
        id: 'npm:libraries',
        reason: 'web pins knip',
        expires: null,
        project: 'apps/web',
        subject: 'knip',
      },
      {
        id: 'npm:libraries',
        reason: 'missing project key is fine',
        expires: null,
        project: null,
        subject: null,
      },
    ])
    // The legacy map keeps one entry per id: the unscoped one.
    expect(waived.get('npm:libraries').reason).toBe(
      'missing project key is fine',
    )
  })

  it('a scoped waiver alone never waives the legacy unscoped finding', async () => {
    await write({ 'gate:knip': [{ reason: 'r', project: 'apps/web' }] })
    const { waived, waivers } = await loadExceptions(root, '2026-08-27')
    expect(waived.has('gate:knip')).toBe(false)
    expect(waivers).toHaveLength(1)
  })

  it('an array entry with no reason or an expired date is a finding', async () => {
    await write({
      'gate:knip': [{ project: 'a' }, { reason: 'r', expires: '2026-01-01' }],
    })
    const { waivers, findings } = await loadExceptions(root, '2026-08-27')
    expect(waivers).toEqual([])
    expect(findings.map((f) => f.message)).toEqual([
      'waiver for `gate:knip` has no reason',
      'waiver for `gate:knip` expired on 2026-01-01',
    ])
  })

  it('a file that is not an object is a finding, not a crash', async () => {
    for (const value of [null, 3, ['gate:knip']]) {
      await write(value)
      const { waivers, findings } = await loadExceptions(root, '2026-08-27')
      expect(waivers).toEqual([])
      expect(findings.map((f) => f.id)).toEqual(['exceptions'])
    }
  })
})
