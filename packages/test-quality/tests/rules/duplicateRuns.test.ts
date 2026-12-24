import { describe, expect, it } from 'vitest'

import { duplicateRuns } from '@/rules/duplicateRuns.js'

const A_TEST = '/r/a.test.ts'

describe('duplicateRuns', () => {
  // One project's trap, 2026-10-04: `extends: true` concatenated the root
  // include into the dom project, so every file also ran under jsdom.
  it('flags a file two projects both run', () => {
    const findings = duplicateRuns([
      { file: A_TEST, project: 'dom', environment: 'jsdom' },
      { file: A_TEST, project: 'node', environment: 'node' },
      { file: '/r/b.test.ts', project: 'node', environment: 'node' },
    ])
    expect(findings).toEqual([
      expect.objectContaining({
        rule: 'duplicate-file-run',
        message: '1 of 2 test files run more than once',
        evidence: ['/r/a.test.ts (dom, node)'],
      }),
    ])
  })
  it('names the projects in a stable order whatever order they reported in', () => {
    const [finding] = duplicateRuns([
      { file: A_TEST, project: 'node', environment: 'node' },
      { file: A_TEST, project: 'dom', environment: 'jsdom' },
    ])
    expect(finding?.evidence).toEqual(['/r/a.test.ts (dom, node)'])
  })
  it('counts the browser instances of one project once', () => {
    const run = (project: string, browserParent: string) => ({
      file: A_TEST,
      project,
      environment: 'browser',
      browserParent,
    })
    const instances = [run('chromium', ''), run('firefox', '')]
    expect(duplicateRuns(instances)).toEqual([])
    expect(
      duplicateRuns([
        ...instances,
        { file: A_TEST, project: 'node', environment: 'node' },
      ])[0]?.evidence,
    ).toEqual(['/r/a.test.ts (chromium, node)'])
    expect(
      duplicateRuns([run('ui (chromium)', 'ui'), run('e2e (chromium)', 'e2e')]),
    ).toHaveLength(1)
  })
  // Vitest lists a file of a project with `typecheck` once per pool.
  it('counts a file one project runs and type-checks once', () => {
    const root = { file: A_TEST, project: '', environment: 'node' }
    expect(duplicateRuns([root, root])).toEqual([])
    expect(
      duplicateRuns([
        root,
        root,
        { file: A_TEST, project: 'dom', environment: 'jsdom' },
      ])[0]?.evidence,
    ).toEqual(['/r/a.test.ts (, dom)'])
  })
  it('passes a suite where each file runs once', () => {
    expect(
      duplicateRuns([
        { file: A_TEST, project: 'dom', environment: 'jsdom' },
        { file: '/r/b.test.ts', project: 'node', environment: 'node' },
      ]),
    ).toEqual([])
  })
})
