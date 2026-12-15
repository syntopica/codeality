import { describe, expect, it } from 'vitest'

import { toFinding } from '../../src/doctor/toFinding.mjs'

const scope = { repo: 'acme', project: 'apps/web', ecosystem: 'npm' }

describe('toFinding', () => {
  it('maps a legacy finding onto the uniform fields in a fixed key order', () => {
    const result = toFinding(
      {
        id: 'gate:knip',
        level: 'warn',
        message: 'knip is never invoked',
        detail: 'Add pnpm knip to check:ci.',
      },
      scope,
    )
    expect(result).toEqual({
      schemaVersion: 1,
      repo: 'acme',
      project: 'apps/web',
      ecosystem: 'npm',
      id: 'gate:knip',
      subject: null,
      severity: 'warn',
      status: 'open',
      expected: null,
      actual: 'knip is never invoked',
      evidence: [],
      fix: { kind: 'manual', text: 'Add pnpm knip to check:ci.' },
    })
    expect(Object.keys(result)).toEqual([
      'schemaVersion',
      'repo',
      'project',
      'ecosystem',
      'id',
      'subject',
      'severity',
      'status',
      'expected',
      'actual',
      'evidence',
      'fix',
    ])
  })

  it('marks a finding that carries a legacy fix as automatic', () => {
    const operation = { kind: 'set-script', name: 'lint', value: 'eslint .' }
    const result = toFinding(
      { id: 'lint', level: 'error', message: 'm', detail: 'd', fix: operation },
      scope,
    )
    expect(result.fix).toEqual({ kind: 'auto', operation, text: 'd' })
  })

  it('keeps explicit subject, status, expected, actual and evidence', () => {
    const result = toFinding(
      {
        id: 'npm:libraries',
        level: 'error',
        message: 'ignored when actual is given',
        subject: '@syntopica/tsconfig',
        status: 'blocked',
        expected: '^0.3.2',
        actual: 'blocked by npm:packages',
        evidence: [{ path: 'package.json', line: 4 }],
      },
      scope,
    )
    expect(result).toMatchObject({
      subject: '@syntopica/tsconfig',
      status: 'blocked',
      expected: '^0.3.2',
      actual: 'blocked by npm:packages',
      evidence: [{ path: 'package.json', line: 4 }],
    })
  })

  it('turns a legacy waived finding into status waived with its waiver', () => {
    const result = toFinding(
      {
        id: 'gate:knip',
        level: 'error',
        message: 'm',
        waiver: { reason: 'tracked', expires: '2027-01-01' },
      },
      scope,
    )
    expect(result.status).toBe('waived')
    expect(result.waiver).toEqual({ reason: 'tracked', expires: '2027-01-01' })
  })
})
