import { findNodeAtLocation, parseTree } from 'jsonc-parser'

/**
 * The document with a missing key added on a line of its own, after the last
 * key of the deepest object of `pointer` that exists. Null when the key is
 * there, or when that object is empty or written on one line.
 * jsonc-parser would lay out the key before it again, and undo Prettier.
 */
export function appendJsonKey(text, pointer, value, { indent, eol }) {
  const root = parseTree(text)
  if (!root || findNodeAtLocation(root, pointer)) return null
  let depth = pointer.length - 1
  while (!findNodeAtLocation(root, pointer.slice(0, depth))) depth -= 1
  const parent = findNodeAtLocation(root, pointer.slice(0, depth))
  const last = parent.type === 'object' ? parent.children.at(-1) : undefined
  if (!last) return null
  const margin = text.slice(
    text.lastIndexOf('\n', last.offset) + 1,
    last.offset,
  )
  if (margin.trim() !== '' || !text.slice(0, last.offset).includes('\n')) {
    return null
  }
  const nested = pointer
    .slice(depth + 1)
    .reduceRight((inner, key) => ({ [key]: inner }), value)
  const body = JSON.stringify(nested, null, indent).replaceAll(
    '\n',
    `${eol}${margin}`,
  )
  const end = last.offset + last.length
  return `${text.slice(0, end)},${eol}${margin}${JSON.stringify(pointer[depth])}: ${body}${text.slice(end)}`
}
