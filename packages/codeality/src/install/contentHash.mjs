import { createHash } from 'node:crypto'

/**
 * The sha256 of a file's text, or null for a file that does not exist. An
 * operation records it at planning time and the writer compares it again
 * just before writing.
 */
export function contentHash(text) {
  return text == null ? null : createHash('sha256').update(text).digest('hex')
}
