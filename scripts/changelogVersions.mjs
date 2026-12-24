/**
 * The versions a CHANGELOG has a heading for, written `## 1.2.0` or, as Keep a
 * Changelog does, `## [1.2.0] - 2026-01-31`.
 */
export function changelogVersions(text) {
  return new Set(
    text
      .split('\n')
      .map((line) => /^## (?:\[([^\]]+)\](?: - \S+)?|(\S+))\s*$/.exec(line))
      .filter(Boolean)
      .map(([, bracketed, bare]) => bracketed ?? bare),
  )
}
