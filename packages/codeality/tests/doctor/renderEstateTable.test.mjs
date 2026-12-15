import { describe, expect, it } from 'vitest'

import { renderEstateTable } from '../../src/doctor/renderEstateTable.mjs'
import { finding } from './finding.mjs'

describe('renderEstateTable', () => {
  it('one row per project with counts and a verdict, then the totals', () => {
    const text = renderEstateTable({
      repos: [
        {
          name: 'alpha',
          projects: [
            { path: '.', ecosystem: 'npm', adopted: true, findings: [] },
            {
              path: 'tools/py',
              ecosystem: 'python',
              adopted: true,
              findings: [
                finding({ severity: 'warn' }),
                finding({ status: 'waived' }),
              ],
            },
          ],
          findings: [],
        },
        {
          name: 'beta',
          projects: [
            {
              path: '.',
              ecosystem: 'npm',
              adopted: false,
              findings: [finding()],
            },
          ],
          findings: [],
        },
        {
          name: 'gamma',
          projects: [
            {
              path: '.',
              ecosystem: 'npm',
              adopted: true,
              findings: [finding({ status: 'unknown' })],
            },
          ],
          findings: [],
        },
      ],
      unsupported: ['notes'],
      ignored: [{ path: 'clone', reason: 'third-party' }],
    })
    expect(text).toBe(
      [
        'project         ecosystem  errors  warnings  blocked  unknown  waived  verdict',
        '------------------------------------------------------------------------------',
        'alpha           npm        0       0         0        0        0       fully wired',
        'alpha/tools/py  python     0       1         0        0        1       open',
        'beta            npm        1       0         0        0        0       not adopted',
        'gamma           npm        0       0         0        1        0       not verified',
        '',
        'unsupported: notes',
        'ignored: clone (third-party)',
        '',
        '4 projects: 1 fully wired, 1 not adopted, 1 unsupported, 1 ignored',
        '',
      ].join('\n'),
    )
  })

  it('a repository-level finding counts against every project of that repository', () => {
    const text = renderEstateTable({
      repos: [
        {
          name: 'alpha',
          projects: [
            { path: '.', ecosystem: 'npm', adopted: true, findings: [] },
          ],
          findings: [finding({ ecosystem: 'repo', id: 'hooks' })],
        },
      ],
      unsupported: [],
      ignored: [],
    })
    expect(text).toContain('alpha    npm        1       0')
    expect(text).toContain('1 projects: 0 fully wired')
  })

  it('a workspace root that is itself a repository names its projects plainly', () => {
    const text = renderEstateTable({
      repos: [
        {
          name: '.',
          projects: [
            { path: 'reports', ecosystem: 'npm', adopted: false, findings: [] },
          ],
          findings: [],
        },
      ],
      unsupported: [],
      ignored: [],
    })
    expect(text).toMatch(/^reports\s+npm/m)
  })
})
