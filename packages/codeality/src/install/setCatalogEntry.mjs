import { isScalar, parseDocument } from 'yaml'

/**
 * The text of pnpm-workspace.yaml with the entry of `name` in `catalog` set to
 * `value`, every other byte as written; null when there is no such entry.
 */
export function setCatalogEntry(text, catalog, name, value) {
  const document = parseDocument(text)
  const paths = [['catalogs', catalog, name]]
  if (catalog === 'default') paths.push(['catalog', name])
  const node = paths
    .map((path) => document.getIn(path, true))
    .find((found) => isScalar(found))
  if (!node) return null
  const [start, end] = node.range
  // The quote the entry has; a plain `>=1` or `*` would not be a string.
  const written = text[start]
  const quote = /["']/.test(written)
    ? written
    : /^[>|*&!%@`{[]/.test(value)
      ? "'"
      : ''
  return `${text.slice(0, start)}${quote}${value}${quote}${text.slice(end)}`
}
