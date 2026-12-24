import { RUNNER_VALUE_FLAG } from '@/model/RUNNER_VALUE_FLAG.js'

/**
 * Whether the word at `at` is the `run` of yarn or bun, which start an
 * installed binary when no script has the name that follows. npm and pnpm do
 * not: their `run eslint` is always a script.
 */
export const isRunAsBinary = (words: string[], at: number): boolean =>
  words[at] === 'run' &&
  /^(?:yarn|bun)$/.test(
    words
      .slice(0, at)
      .findLast(
        (word, index) =>
          !word.startsWith('-') &&
          !RUNNER_VALUE_FLAG.test(words[index - 1] ?? ''),
      ) ?? '',
  )
