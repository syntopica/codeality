import { stripBom } from '../config/stripBom.mjs'
import { allowBuild } from './allowBuild.mjs'
import { contentHash } from './contentHash.mjs'
import { pinAction } from './pinAction.mjs'
import { replaceVersioned } from './replaceVersioned.mjs'
import { setCatalogEntry } from './setCatalogEntry.mjs'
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
 * - `catalog-set`: sets the entry of `name` in a pnpm `catalog`.
 * - `allow-build`: lets the package `name` run its install script.
 * - `append`: adds `content` at the end, after a blank line, once.
 * - `merge`: the whole text an ecosystem's `init` planned, for a file that
 *   still hashes to `base`.
 * - `replace`: each `[from, to]` of `pairs`, everywhere it appears; the first
 *   one has to appear.
 * - `pin-action`: the action `from` at `commit`, `version` in a comment.
 * - `conflict`: never applies; it carries the `reason` of an `init`.
 */
export function applyEdit(current, edit) {
  if (edit.type === 'conflict') return { conflict: edit.reason }
  if (edit.type === 'create') {
    return current == null || current === edit.content
      ? { text: edit.content }
      : { conflict: 'already exists' }
  }
  if (edit.type === 'allow-build') {
    const text = allowBuild(current, edit.name)
    return text === null
      ? { conflict: `add ${edit.name}: true to allowBuilds by hand` }
      : { text }
  }
  if (current == null) return { conflict: 'file is missing' }
  if (edit.type === 'catalog-set') {
    const { catalog, name, value } = edit
    const text = setCatalogEntry(current, catalog, name, value)
    return text === null
      ? { conflict: `set ${name} to ${value} in catalog ${catalog} by hand` }
      : { text }
  }
  if (edit.type === 'append') {
    return current.includes(edit.content)
      ? { text: current }
      : { text: `${current.trimEnd()}\n\n${edit.content}` }
  }
  if (edit.type === 'merge') {
    return current === edit.content || contentHash(current) === edit.base
      ? { text: edit.content }
      : {
          conflict:
            'another change of this plan comes first; run install again',
        }
  }
  if (edit.type === 'replace') {
    const [[first, replacement]] = edit.pairs
    if (replaceVersioned(current, first, replacement) === current) {
      return current.includes(replacement)
        ? { text: current }
        : { conflict: `${first} not found` }
    }
    return {
      text: edit.pairs.reduce(
        (text, [from, to]) => replaceVersioned(text, from, to),
        current,
      ),
    }
  }
  if (edit.type === 'pin-action') return { text: pinAction(current, edit) }
  if (edit.type === 'insert-after') {
    if (current.includes(edit.content)) return { text: current }
    // eslint-disable-next-line security/detect-non-literal-regexp -- the pattern comes from a check, not from the project
    const match = new RegExp(edit.pattern).exec(current)
    if (!match) return { conflict: 'anchor not found' }
    const at = match.index + match[0].length
    return { text: current.slice(0, at) + edit.content + current.slice(at) }
  }
  // A byte order mark stays where it was; no JSON parser reads one.
  const json = stripBom(current)
  const bom = current.slice(0, current.length - json.length)
  let existing
  try {
    existing = JSON.parse(json)
  } catch {
    return { conflict: 'not valid JSON' }
  }
  for (const key of edit.pointer) existing = existing?.[key]
  if (existing === undefined || edit.owned) {
    return existing === edit.value
      ? { text: current }
      : { text: bom + setJsonKey(json, edit.pointer, edit.value) }
  }
  if (JSON.stringify(existing) === JSON.stringify(edit.value)) {
    return { text: current }
  }
  return {
    conflict: `${edit.pointer.join('.')} is ${JSON.stringify(existing)}`,
    proposed: JSON.stringify(edit.value),
  }
}
