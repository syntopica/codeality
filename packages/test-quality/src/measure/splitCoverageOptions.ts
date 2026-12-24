import { COVERAGE_RERUN_OPTIONS } from '@/measure/COVERAGE_RERUN_OPTIONS.js'
import { coverageOptionName } from '@/measure/coverageOptionName.js'

/**
 * The vitest arguments in groups: a coverage option written `--option value`
 * together with its value, everything from a `--` on as one group, and every
 * other argument alone.
 */
export const splitCoverageOptions = (args: string[]): string[][] => {
  const groups: string[][] = []
  let index = 0
  while (index < args.length) {
    const arg = args[index] ?? ''
    if (arg === '--') return [...groups, args.slice(index)]
    const name = arg.includes('=') ? undefined : coverageOptionName(arg)
    const value = name && COVERAGE_RERUN_OPTIONS.get(name)
    const size = value && value.test(args[index + 1] ?? '') ? 2 : 1
    groups.push(args.slice(index, index + size))
    index += size
  }
  return groups
}
