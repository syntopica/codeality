import { dirname } from 'node:path'

/** `directory` and every directory above it, nearest first. */
export const ancestorDirectories = (directory: string): string[] => {
  const parent = dirname(directory)
  return parent === directory
    ? [directory]
    : [directory, ...ancestorDirectories(parent)]
}
