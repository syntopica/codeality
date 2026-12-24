import { posix } from 'node:path'

import { shellWords } from '@/inventory/shellWords.js'

/**
 * The directory the shell is in after a command, relative to the project
 * root. A computed part of a `cd` target is taken for the root: a hook writes
 * `cd "$(git rev-parse --show-toplevel)"` or `cd "$(dirname "$0")/.."`.
 */
export const directoryAfter = (command: string, directory: string): string => {
  const words = shellWords(command)
  const at = words.findIndex(
    (word) => !['then', 'do', 'else', '{'].includes(word),
  )
  if (words[at] !== 'cd') return directory
  const target = (
    words.slice(at + 1).find((word) => !word.startsWith('-')) ?? '.'
  ).replaceAll(/["']/g, '')
  const computed = /[$`]/.test(target)
  const path = computed ? target.replace(/^.*[$`)}]\w*\/?/s, '') : target
  const resolved = posix
    .join(computed ? '.' : directory, path)
    .replace(/(?<=.)\/$/, '')
  return computed && /^\.\.(?:\/\.\.)*$/.test(resolved) ? '.' : resolved
}
