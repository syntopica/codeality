/**
 * The first line (from 1) of a TOML or YAML text that holds `entry` outside a
 * comment, at or after the line matching `after`; null when there is none.
 * The entry must stand alone: `D1` is not found in `D107`.
 */
export function lineOfEntry(text, entry, after = null) {
  const lines = text.split('\n')
  const start = after ? lines.findIndex((line) => after.test(line)) : 0
  if (start < 0) return null
  const escaped = entry.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
  // eslint-disable-next-line security/detect-non-literal-regexp -- the entry is escaped above
  const pattern = new RegExp(String.raw`(?<![\w-])${escaped}(?![\w-])`)
  for (let index = start; index < lines.length; index += 1) {
    if (pattern.test(lines[index].replace(/(?:^|\s)#.*$/, ''))) return index + 1
  }
  return null
}
