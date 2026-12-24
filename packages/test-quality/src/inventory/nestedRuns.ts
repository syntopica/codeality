import { directoryAfter } from '@/inventory/directoryAfter.js'
import { inDirectory } from '@/inventory/inDirectory.js'

/**
 * Every `run` string inside a hook's `commands`, `jobs` and `group` blocks, in
 * order. One that has a `root:`, its own or its group's, starts with the `cd`
 * lefthook does for it.
 */
export const nestedRuns = (value: unknown, inherited = '.'): string[] => {
  if (typeof value !== 'object' || value === null) return []
  const root = (value as Record<string, unknown>)['root']
  const directory =
    typeof root === 'string' ? directoryAfter(`cd '${root}'`, '.') : inherited
  return Object.entries(value).flatMap(([key, child]: [string, unknown]) =>
    key === 'run' && typeof child === 'string'
      ? [inDirectory(directory, child)]
      : nestedRuns(child, directory),
  )
}
