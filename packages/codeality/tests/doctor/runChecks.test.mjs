import { describe, expect, it } from 'vitest'

import { runChecks } from '../../src/doctor/runChecks.mjs'

const scope = { repo: 'acme', project: '.', ecosystem: 'npm' }

const check = (id, inspect, extra = {}) => ({
  id,
  ecosystem: 'npm',
  scope: 'project',
  applies: () => true,
  inspect,
  ...extra,
})

describe('runChecks', () => {
  it('blocks a dependent check behind a failing prerequisite, runs the rest', async () => {
    let gateRan = false
    const findings = await runChecks(
      [
        check('npm:packages', () => [
          {
            id: 'npm:packages',
            level: 'error',
            message: 'missing eslint-config',
          },
        ]),
        check(
          'gate',
          () => {
            gateRan = true
            return []
          },
          { requires: ['npm:packages'] },
        ),
        check('ci', () => [
          { id: 'ci', level: 'error', message: 'no workflow' },
        ]),
      ],
      {},
      { scope, waivers: [] },
    )
    expect(gateRan).toBe(false)
    expect(findings.map((f) => [f.id, f.status, f.actual])).toEqual([
      ['npm:packages', 'open', 'missing eslint-config'],
      ['gate', 'blocked', 'blocked by npm:packages'],
      ['ci', 'open', 'no workflow'],
    ])
    expect(findings[1].severity).toBe('error')
  })

  it('does not block behind a prerequisite whose error is waived', async () => {
    const findings = await runChecks(
      [
        check('npm:packages', () => [
          { id: 'npm:packages', level: 'error', message: 'm' },
        ]),
        check('gate', () => [], { requires: ['npm:packages'] }),
      ],
      {},
      { scope, waivers: [{ id: 'npm:packages', reason: 'r' }] },
    )
    expect(findings.map((f) => f.status)).toEqual(['waived'])
  })

  it('turns a throwing check into one unknown finding and continues', async () => {
    const findings = await runChecks(
      [
        check('broken', () => {
          throw new Error('cannot parse lefthook.yml')
        }),
        check('ok', async () => [{ id: 'ok', level: 'warn', message: 'w' }]),
      ],
      {},
      { scope, waivers: [] },
    )
    expect(findings.map((f) => [f.id, f.status, f.actual])).toEqual([
      ['broken', 'unknown', 'cannot parse lefthook.yml'],
      ['ok', 'open', 'w'],
    ])
  })

  it('skips a check that does not apply', async () => {
    const findings = await runChecks(
      [
        check('x', () => [{ id: 'x', level: 'error', message: 'm' }], {
          applies: () => false,
        }),
      ],
      {},
      { scope, waivers: [] },
    )
    expect(findings).toEqual([])
  })

  it('marks a finding waived with the most specific matching waiver', async () => {
    const findings = await runChecks(
      [
        check('gate:knip', () => [
          { id: 'gate:knip', level: 'error', message: 'm' },
        ]),
      ],
      {},
      {
        scope,
        waivers: [
          { id: 'gate:knip', reason: 'broad' },
          { id: 'gate:knip', project: '.', reason: 'narrow' },
        ],
      },
    )
    expect(findings[0].status).toBe('waived')
    expect(findings[0].waiver.reason).toBe('narrow')
  })
  it('hands each open finding to onOpen, and no waived one', async () => {
    const seen = []
    await runChecks(
      [
        check('a', () => [
          { id: 'a', level: 'error', message: 'open' },
          { id: 'b', level: 'error', message: 'waived' },
        ]),
      ],
      { marker: 1 },
      {
        scope,
        waivers: [{ id: 'b', reason: 'accepted' }],
        onOpen: (found, ctx, finding) =>
          seen.push([found.id, ctx.marker, finding.id, finding.status]),
      },
    )
    expect(seen).toEqual([['a', 1, 'a', 'open']])
  })
})
