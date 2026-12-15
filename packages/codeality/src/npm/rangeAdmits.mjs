import { compareSemver } from '../versions/compareSemver.mjs'

/**
 * Whether an npm range admits a version: true, false, or null for a form
 * this does not evaluate (`workspace:`, a URL or git spec, a union). Covers
 * what manifests actually use: caret (0.x locked to the minor, 0.0.x to the
 * patch), tilde, exact, `>=`, x-ranges and `*`.
 */
export function rangeAdmits(range, version) {
  const spec = range.trim()
  if (spec === '*' || spec === '' || spec === 'latest') return true
  if (/[|:/\s]/.test(spec)) return null
  const match =
    /^(\^|~|>=)?v?(\d+|x|\*)(?:\.(\d+|x|\*))?(?:\.(\d+|x|\*))?(-[\w.]+)?$/.exec(
      spec,
    )
  if (!match) return null
  const [, operator = '', ...rest] = match
  const parts = rest
    .slice(0, 3)
    .map((part) =>
      part == null || part === 'x' || part === '*' ? null : Number(part),
    )
  const [major, minor, patch] = version.split('-')[0].split('.').map(Number)
  const floor = parts.map((part) => part ?? 0).join('.') + (rest[3] ?? '')
  if (compareSemver(version, floor) < 0) return false
  if (operator === '>=') return true
  const wildcard = parts.findIndex((part) => part == null)
  if (wildcard !== -1) {
    const fixed = [major, minor, patch].slice(0, wildcard)
    return fixed.every((value, index) => value === parts[index])
  }
  if (operator === '') return compareSemver(version, floor) === 0
  if (operator === '~') return major === parts[0] && minor === parts[1]
  if (parts[0] !== 0) return major === parts[0]
  if (parts[1] !== 0) return major === 0 && minor === parts[1]
  return major === 0 && minor === 0 && patch === parts[2]
}
