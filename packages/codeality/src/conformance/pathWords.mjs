import { posix } from 'node:path'

const normalise = (word) => posix.normalize(word).replace(/(?<=.)\/$/, '')

/**
 * The words of a script or runner file, each read as a normalised path, so
 * that one path is never found inside a longer one.
 */
export function pathWords(text) {
  return new Set(
    text
      .split(/[\s"'`,;&|=()[\]{}]+/)
      .filter(Boolean)
      .map(normalise),
  )
}
