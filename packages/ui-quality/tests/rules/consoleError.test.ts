import { describe, expect, it } from 'vitest'

import { consoleError } from '@/rules/consoleError.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

describe('consoleError', () => {
  it('reports each distinct console error once, without format arguments', () => {
    const findings = consoleError(
      snapshotOf([], {
        consoleErrors: [
          '%c%s%c [i18n] MISSING_MESSAGE: tags.tableLabel background: #e6e6e6; color: #000;',
          '%c%s%c [i18n] MISSING_MESSAGE: tags.tableLabel background: #e6e6e6; color: #000;',
          'Encountered two children with the same key',
        ],
      }),
      ruleContext(),
    )
    expect(findings.map((finding) => finding.identity)).toEqual([
      '[i18n] MISSING_MESSAGE: tags.tableLabel',
      'Encountered two children with the same key',
    ])
  })
  it('gives one identity to a message that differs only in its time', () => {
    const identities = (line: string) =>
      consoleError(
        snapshotOf([], { consoleErrors: [line] }),
        ruleContext(),
      ).map((finding) => finding.identity)
    const first = identities('[2026-12-24T12:55:30.408Z] store: unreachable')
    expect(identities('[2026-12-25T08:01:02.000Z] store: unreachable')).toEqual(
      first,
    )
    expect(
      identities('[2026-12-24T12:55:30.408Z] auth: unreachable'),
    ).not.toEqual(first)
    expect(identities('24/12/2026 9:05:01 sync 1798116959414 failed')).toEqual(
      identities('25/12/2026 10:00:00 sync 1798203359414 failed'),
    )
  })
  it.each([
    [
      'at Mon Dec 29 2025 12:00:00 GMT+0100 (Central European Standard Time)',
      'at Tue Jun 30 2026 09:15:42 GMT+0200 (Central European Summer Time)',
    ],
    ['at Mon, 29 Dec 2025 12:00:00 GMT', 'at Tue, 30 Dec 2025 08:01:02 GMT'],
    ['at 3:05:09 PM', 'at 11:15:00 AM'],
    ['at 12:05', 'at 9:41'],
    ['at 12:05PM', 'at 9:41AM'],
    ['on 12/29/25', 'on 1/2/26'],
    [
      `${'x'.repeat(190)} 2026-12-24T12:55:30Z`,
      `${'x'.repeat(190)} 2027-01-05T01:02:03Z`,
    ],
  ])('reads "%s" and "%s" as one message', (first, second) => {
    const findings = consoleError(
      snapshotOf([], { consoleErrors: [first, second] }),
      ruleContext(),
    )
    expect(findings).toHaveLength(1)
  })
  it.each([
    ['at app.js:12:34', 'at app.js:15:34'],
    [
      'Failed to load resource: 404: /o/1234567890123',
      'Failed to load resource: 404: /o/1999999999999',
    ],
    [
      `Failed to load resource: ${'a'.repeat(200)}/logs`,
      `Failed to load resource: ${'a'.repeat(200)}/metrics`,
    ],
  ])('tells "%s" from "%s"', (first, second) => {
    const findings = consoleError(
      snapshotOf([], { consoleErrors: [first, second] }),
      ruleContext(),
    )
    expect(new Set(findings.map(({ identity }) => identity)).size).toBe(2)
    expect(new Set(findings.map(({ message }) => message)).size).toBe(2)
  })
  it('stays quiet on a page that logs nothing', () => {
    expect(consoleError(snapshotOf([]), ruleContext())).toEqual([])
  })
})
