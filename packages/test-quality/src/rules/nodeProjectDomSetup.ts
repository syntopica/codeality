import { domSetupImports } from '@/inventory/domSetupImports.js'
import type { Finding } from '@/model/Finding.js'
import type { TestFile } from '@/model/TestFile.js'

/**
 * A node project whose setup files import DOM-only modules. Setup runs before
 * every file of the project, so each one pays for matchers and renderers it
 * cannot use. In one project (2026-12-15) dropping
 * `@testing-library/jest-dom/vitest` from the node project's setup took
 * setup from 59-62% of that project's work to 26-28%, every file passing.
 */
export const nodeProjectDomSetup = (
  files: TestFile[],
  readText: (path: string) => string | undefined,
): Finding[] => {
  const setups = new Map<string, Set<string>>()
  for (const { project, environment, setupFiles = [] } of files) {
    if (environment !== 'node') continue
    const known = setups.get(project) ?? new Set<string>()
    for (const setup of setupFiles) known.add(setup)
    setups.set(project, known)
  }
  const evidence = [...setups].flatMap(([project, paths]) =>
    [...paths].flatMap((setup) => {
      const modules = domSetupImports(setup, readText(setup) ?? '')
      return modules.length === 0
        ? []
        : [`${project || '(root)'}: ${setup} imports ${modules.join(', ')}`]
    }),
  )
  if (evidence.length === 0) return []
  return [
    {
      rule: 'node-project-dom-setup',
      severity: 'error',
      message: `${String(evidence.length)} setup files of node projects import DOM-only modules every file of the project loads`,
      evidence: evidence.toSorted(),
    },
  ]
}
