import { setJsonKey } from './setJsonKey.mjs'

/**
 * Applies one typed edit to a file's text (null when the file is absent)
 * and returns `{ text }`, or `{ conflict, proposed? }` when the edit would
 * overwrite something install does not own. Pure: the planner chains it,
 * the writer only writes what it returned.
 *
 * - `create`: the file must be absent.
 * - `json-set`: adds a key; replaces a different value only when `owned`.
 * - `insert-after`: inserts `content` after the first match of `pattern`,
 *   once.
 */
export function applyEdit(current, edit) {
  if (edit.type === 'create') {
    return current == null
      ? { text: edit.content }
      : { conflict: 'already exists' }
  }
  if (current == null) return { conflict: 'file is missing' }
  if (edit.type === 'insert-after') {
    if (current.includes(edit.content)) return { text: current }
    // eslint-disable-next-line security/detect-non-literal-regexp -- the pattern comes from a check, not from the project
    const match = new RegExp(edit.pattern).exec(current)
    if (!match) return { conflict: 'anchor not found' }
    const at = match.index + match[0].length
    return { text: current.slice(0, at) + edit.content + current.slice(at) }
  }
  let existing
  try {
    existing = JSON.parse(current)
  } catch {
    return { conflict: 'not valid JSON' }
  }
  for (const key of edit.pointer) existing = existing?.[key]
  if (existing === undefined || edit.owned) {
    return existing === edit.value
      ? { text: current }
      : { text: setJsonKey(current, edit.pointer, edit.value) }
  }
  if (JSON.stringify(existing) === JSON.stringify(edit.value)) {
    return { text: current }
  }
  return {
    conflict: `${edit.pointer.join('.')} is ${JSON.stringify(existing)}`,
    proposed: JSON.stringify(edit.value),
  }
}
