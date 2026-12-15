/**
 * -1, 0 or 1 comparing two semver strings (a leading `v` is ignored).
 * A prerelease sorts below its release; prerelease identifiers compare
 * numerically when both are numbers, as text otherwise.
 */
export function compareSemver(a, b) {
  const parse = (version) => {
    const [core, pre] = version.replace(/^v/, '').split('-', 2)
    return {
      core: core.split('.').map((part) => Number(part) || 0),
      pre: pre == null ? null : pre.split('.'),
    }
  }
  const left = parse(a)
  const right = parse(b)
  for (let index = 0; index < 3; index += 1) {
    const diff = (left.core[index] ?? 0) - (right.core[index] ?? 0)
    if (diff) return diff < 0 ? -1 : 1
  }
  if (!left.pre || !right.pre) {
    if (left.pre === right.pre) return 0
    return left.pre ? -1 : 1
  }
  const length = Math.max(left.pre.length, right.pre.length)
  for (let index = 0; index < length; index += 1) {
    const x = left.pre[index]
    const y = right.pre[index]
    if (x === y) continue
    if (x == null) return -1
    if (y == null) return 1
    const numeric = /^\d+$/.test(x) && /^\d+$/.test(y)
    if (numeric) return Number(x) < Number(y) ? -1 : 1
    return x < y ? -1 : 1
  }
  return 0
}
