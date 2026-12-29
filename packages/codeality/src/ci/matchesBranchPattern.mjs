/**
 * Whether a GitHub branch pattern matches a branch: `*` stops at `/`, `**`
 * does not, and `?`, `+` and `[...]` mean what they mean in a regular
 * expression. A pattern that cannot be read matches, so nothing is reported
 * on a guess.
 */
export function matchesBranchPattern(pattern, branch) {
  const source = String(pattern)
    .replaceAll(/[$().^{|}\\]/g, String.raw`\$&`)
    .replaceAll(/\*\*?/g, (stars) => (stars.length > 1 ? '.*' : '[^/]*'))
  try {
    // eslint-disable-next-line security/detect-non-literal-regexp -- a branch filter, matched against one branch name
    return new RegExp(`^${source}$`).test(branch)
  } catch {
    return true
  }
}
