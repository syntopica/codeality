import { describe, expect, it } from 'vitest'

import type { TestFile } from '@/model/TestFile.js'
import { nodeProjectDomSetup } from '@/rules/nodeProjectDomSetup.js'

const setup = '/repo/src/test/setup.ts'
const nodeSetup = '/repo/src/test/setup-node.ts'
const sources: Record<string, string> = {
  [setup]:
    "import '@testing-library/jest-dom/vitest'\nimport { vi } from 'vitest'",
  [nodeSetup]: "import { vi } from 'vitest'\nprocess.env['X'] ??= 'y'",
}
const read = (path: string): string | undefined => sources[path]
const file = (
  name: string,
  project: string,
  environment: string,
  setupFiles: string[],
): TestFile => ({ file: `/repo/${name}`, project, environment, setupFiles })

describe('nodeProjectDomSetup', () => {
  // One project, 2026-12-15: both projects shared one setup file.
  it('flags a node project whose setup imports DOM-only modules', () => {
    const findings = nodeProjectDomSetup(
      [
        file('a.test.ts', 'node', 'node', [setup]),
        file('b.test.ts', 'node', 'node', [setup]),
        file('c.test.tsx', 'dom', 'jsdom', [setup]),
      ],
      read,
    )
    expect(findings).toEqual([
      expect.objectContaining({
        rule: 'node-project-dom-setup',
        evidence: [`node: ${setup} imports @testing-library/jest-dom/vitest`],
      }),
    ])
  })
  // consumer-ba, 2026-12-15: a config without `projects` names its project ''.
  it('names an unnamed root project', () => {
    expect(
      nodeProjectDomSetup([file('a.test.ts', '', 'node', [setup])], read)[0]
        ?.evidence,
    ).toEqual([`(root): ${setup} imports @testing-library/jest-dom/vitest`])
  })
  // False positives: the same setup under a DOM project, a node project with
  // its own setup, a project without setup files, and an unreadable path.
  it('passes DOM projects, DOM-free setup and missing files', () => {
    expect(
      nodeProjectDomSetup(
        [
          file('c.test.tsx', 'dom', 'jsdom', [setup]),
          file('d.test.tsx', 'happy', 'happy-dom', [setup]),
          file('a.test.ts', 'node', 'node', [nodeSetup]),
          file('e.test.ts', 'bare', 'node', []),
          file('f.test.ts', 'gone', 'node', ['/repo/missing.ts']),
          { file: '/repo/g.test.ts', project: 'old', environment: 'node' },
        ],
        read,
      ),
    ).toEqual([])
  })
})
