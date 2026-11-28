// Orders two `major.minor.patch` strings. A pre-release suffix is ignored: the
// changelogs only record released versions.
export function compareVersions(a, b) {
  const left = a.split('-')[0].split('.').map(Number)
  const right = b.split('-')[0].split('.').map(Number)
  for (let index = 0; index < 3; index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0)
    if (difference !== 0) return difference
  }
  return 0
}
