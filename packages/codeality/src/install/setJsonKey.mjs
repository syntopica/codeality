import { applyEdits, modify } from 'jsonc-parser'
import { appendJsonKey } from './appendJsonKey.mjs'

/**
 * Sets one key of a JSON document as a text edit, creating parent objects,
 * so every byte outside the key stays as the project wrote it: indentation
 * (read from the first indented line, two spaces when there is none) and
 * line endings are the file's own.
 */
export function setJsonKey(text, pointer, value) {
  const indent = /\n([\t ]+)\S/.exec(text)?.[1] ?? '  '
  const eol = text.includes('\r\n') ? '\r\n' : '\n'
  return (
    appendJsonKey(text, pointer, value, { indent, eol }) ??
    applyEdits(
      text,
      modify(text, pointer, value, {
        formattingOptions: {
          insertSpaces: !indent.startsWith('\t'),
          tabSize: indent.length,
          eol,
        },
      }),
    )
  )
}
