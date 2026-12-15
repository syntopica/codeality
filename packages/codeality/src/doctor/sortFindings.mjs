/**
 * Findings in the one order every renderer prints: repository, project,
 * ecosystem (two can share a path), severity (error, warn, info), id, subject. Plain code-unit comparison, not
 * locale collation, so the order is the same on every machine.
 */
export function sortFindings(findings) {
  const rank = { error: 0, warn: 1, info: 2 }
  const keys = (f) => [
    f.repo,
    f.project,
    f.ecosystem,
    rank[f.severity] ?? 3,
    f.id,
    f.subject ?? '',
  ]
  return [...findings].sort((a, b) => {
    const left = keys(a)
    const right = keys(b)
    for (let index = 0; index < left.length; index += 1) {
      if (left[index] < right[index]) return -1
      if (left[index] > right[index]) return 1
    }
    return 0
  })
}
