/**
 * A pnpm override selector (`name`, `name@<range>`, `parent@<range>>name`) as
 * `{ name, range, parent }`, `parent` being `{ name, range }` or null and each
 * range null when absent. A `>` separates parent and child only after a
 * character that is not a space, `|` or `@`, as in pnpm: elsewhere it belongs
 * to a range.
 */
export function parseOverrideSelector(selector) {
  const split = /[^ |@]>/.exec(selector)
  const part = (text) => {
    const at = text.indexOf('@', 1)
    return at === -1
      ? { name: text, range: null }
      : { name: text.slice(0, at), range: text.slice(at + 1) }
  }
  return split
    ? {
        ...part(selector.slice(split.index + 2)),
        parent: part(selector.slice(0, split.index + 1)),
      }
    : { ...part(selector), parent: null }
}
