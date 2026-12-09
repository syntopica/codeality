import { matchesGlob } from 'node:path'

export const vitestProjectsMatch = (
  project: string,
  patterns: string[],
): boolean => {
  const includes = patterns.filter((pattern) => !pattern.startsWith('!'))
  const excludes = patterns.filter((pattern) => pattern.startsWith('!'))
  return (
    !excludes.some((pattern) => matchesGlob(project, pattern.slice(1))) &&
    (includes.length === 0 ||
      includes.some((pattern) => matchesGlob(project, pattern)))
  )
}
