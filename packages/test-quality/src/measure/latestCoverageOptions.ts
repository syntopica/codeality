import { coverageOptionName } from '@/measure/coverageOptionName.js'
import { splitCoverageOptions } from '@/measure/splitCoverageOptions.js'

/**
 * The vitest arguments with only the last value of each option a coverage
 * rerun sets. vitest refuses an option given twice, so a rerun that adds its
 * values to the caller's arguments would exit before running a test. Every
 * other argument stays as given.
 */
export const latestCoverageOptions = (args: string[]): string[] => {
  const groups = splitCoverageOptions(args)
  const names = groups.map(([first = '']) => coverageOptionName(first))
  return groups
    .filter(
      (_, index) =>
        names[index] === undefined || names.lastIndexOf(names[index]) === index,
    )
    .flat()
}
