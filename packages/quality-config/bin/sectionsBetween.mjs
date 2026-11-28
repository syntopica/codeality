import { compareVersions } from './compareVersions.mjs'

// The releases after `from` up to and including `to`, newest first.
export function sectionsBetween(sections, from, to) {
  return sections
    .filter(
      ({ version }) =>
        compareVersions(version, from) > 0 && compareVersions(version, to) <= 0,
    )
    .toSorted((a, b) => compareVersions(b.version, a.version))
}
