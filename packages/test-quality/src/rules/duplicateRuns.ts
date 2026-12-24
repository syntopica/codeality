import type { Finding } from '@/model/Finding.js'
import type { TestFile } from '@/model/TestFile.js'

/**
 * Files the suite runs more than once. With vitest `projects` and
 * `extends: true`, a project's `include` is added to the root's rather than
 * replacing it, so every file can run in two projects and the run stays
 * green while doing the work twice. Project names are sorted: vitest reports
 * its projects in whichever order they finish collecting, so the evidence
 * would otherwise change from one run to the next. The instances of one
 * browser project are one run: covering several browsers is their purpose. So
 * is a project listed twice, once to run the file and once to type-check it.
 */
export const duplicateRuns = (files: TestFile[]): Finding[] => {
  const projects = new Map<string, Set<string>>()
  const seen = new Set<string>()
  for (const { file, project, browserParent } of files) {
    const instance = JSON.stringify([file, browserParent])
    if (browserParent !== undefined && seen.has(instance)) continue
    seen.add(instance)
    projects.set(file, (projects.get(file) ?? new Set()).add(project))
  }
  const repeated = [...projects].filter(([, names]) => names.size > 1)
  if (repeated.length === 0) return []
  return [
    {
      rule: 'duplicate-file-run',
      severity: 'error',
      message: `${String(repeated.length)} of ${String(projects.size)} test files run more than once`,
      evidence: repeated.map(
        ([file, names]) => `${file} (${[...names].toSorted().join(', ')})`,
      ),
    },
  ]
}
