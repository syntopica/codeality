const CONTINUED = /(?:\\|(\|\||&&|\|)[ \t]*)\n[ \t]*/g
const CANNOT_FAIL = /\|\|\s*(?:true|exit\s+0|:)[\s;]*$/

/**
 * The lines of a shell block in at most two parts, `{ text, enforcing }`: the
 * ones whose failure fails the step, and the ones ending in `|| true` or
 * `|| exit 0`. A line continued with `\`, `&&` or `|` counts as one.
 */
export function splitEnforcing(text) {
  const lines = text
    .replace(CONTINUED, (_, operator) => (operator ? `${operator} ` : ' '))
    .split('\n')
  const loose = lines.filter((line) => CANNOT_FAIL.test(line))
  if (!loose.length) return [{ text, enforcing: true }]
  const strict = lines.filter((line) => !CANNOT_FAIL.test(line))
  return [
    ...(strict.length ? [{ text: strict.join('\n'), enforcing: true }] : []),
    { text: loose.join('\n'), enforcing: false },
  ]
}
