import { shellWords } from '@/inventory/shellWords.js'

/**
 * The arguments a package manager adds to the end of a script. npm keeps the
 * flags before `--` for itself; pnpm, yarn and bun pass everything on.
 */
export const forwardedArguments = (manager: string, rest: string): string[] => {
  const words = shellWords(rest)
  if (manager !== 'npm') return words
  const end = words.indexOf('--')
  const own = end === -1 ? words : words.slice(0, end)
  return [
    ...own.filter((word) => !word.startsWith('-')),
    ...(end === -1 ? [] : words.slice(end + 1)),
  ]
}
