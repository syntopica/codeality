import { vitestProjectsMatch } from '@/inventory/vitestProjectsMatch.js'

import type { TestFile } from '@/model/TestFile.js'

export const hookHtmlProjects = (
  files: TestFile[],
  segment: string,
): string[] => {
  if (/--no-coverage\b|--coverage(?:\.enabled)?(?:=|\s+)false\b/.test(segment))
    return []
  const selections = [
    ...segment.matchAll(/(?:--project|-p)(?:=|\s+)["']?([^\s"']+)/g),
  ].map((match) => match[1] ?? '')
  const overrides = [
    ...segment.matchAll(/--coverage\.reporter(?:=|\s+)["']?([^\s"']+)/g),
  ].map((match) => match[1])
  const enabled = /--coverage(?:\.enabled)?(?:=true)?(?:\s|$)/.test(segment)
  return files.flatMap(({ project, coverage }) => {
    if (!coverage || !(coverage.enabled || enabled)) return []
    if (!vitestProjectsMatch(project, selections)) return []
    return (overrides.length ? overrides : coverage.reporters).includes('html')
      ? [`${project || '(root)'} (${coverage.provider})`]
      : []
  })
}
