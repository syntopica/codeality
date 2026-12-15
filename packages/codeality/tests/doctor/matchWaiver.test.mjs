import { describe, expect, it } from 'vitest'

import { matchWaiver } from '../../src/doctor/matchWaiver.mjs'
import { finding } from './finding.mjs'

describe('matchWaiver', () => {
  it('matches by id when the waiver names no project or subject', () => {
    const waiver = { id: 'gate:knip', reason: 'r' }
    expect(matchWaiver(finding(), [waiver])).toBe(waiver)
  })

  it('a waiver scoped to another project or subject does not match', () => {
    expect(
      matchWaiver(finding(), [
        { id: 'gate:knip', project: 'apps/web', reason: 'r' },
        { id: 'gate:knip', subject: 'eslint', reason: 'r' },
      ]),
    ).toBeNull()
  })

  it('a scoped waiver beats one without, whatever the order', () => {
    const broad = { id: 'npm:libraries', reason: 'broad' }
    const narrow = {
      id: 'npm:libraries',
      project: 'apps/web',
      subject: 'knip',
      reason: 'narrow',
    }
    const target = finding({
      id: 'npm:libraries',
      project: 'apps/web',
      subject: 'knip',
    })
    expect(matchWaiver(target, [broad, narrow])).toBe(narrow)
    expect(matchWaiver(target, [narrow, broad])).toBe(narrow)
  })

  it('a legacy ci-workflow waiver covers ci:trigger, which replaced its concern', () => {
    const waiver = { id: 'ci-workflow', reason: 'no paid Actions minutes' }
    expect(
      matchWaiver(finding({ id: 'ci:trigger', subject: null }), [waiver]),
    ).toBe(waiver)
    expect(matchWaiver(finding({ id: 'gate:knip' }), [waiver])).toBeNull()
  })
})
