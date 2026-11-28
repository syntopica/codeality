// The `major.minor.patch` prefix of a version, or null when there is none.
// Used before printing, so text read from a committed file is never echoed.
export function normalizeVersion(text) {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(
    typeof text === 'string' ? text : '',
  )
  return match ? `${match[1]}.${match[2]}.${match[3]}` : null
}
