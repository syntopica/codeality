import { hookHtmlProjects } from '@/inventory/hookHtmlProjects.js'
import type { HookReach } from '@/model/HookReach.js'
import type { Observation } from '@/model/Observation.js'
import type { TestFile } from '@/model/TestFile.js'

export const hookCoverageHtml = (
  files: TestFile[],
  reaches: HookReach[],
): Observation[] => {
  const projects = [
    ...new Map(files.map((file) => [file.project, file])).values(),
  ]
  const evidence = new Set<string>()
  for (const { hook, reached, scripts, commands } of reaches) {
    const steps = [
      ...(commands ?? []),
      ...reached.map((name) => scripts[name] ?? ''),
    ]
    const segments = steps.flatMap(
      (step) => step.match(/\bvitest\b[^;&|]*/g) ?? [],
    )
    for (const segment of segments) {
      for (const project of hookHtmlProjects(projects, segment))
        evidence.add(`${hook}: ${project}; ${segment.trim()}`)
    }
  }
  return evidence.size === 0
    ? []
    : [
        {
          name: 'hook-html-coverage',
          message: 'hook-reached Vitest coverage includes the HTML report',
          evidence: [...evidence],
        },
      ]
}
