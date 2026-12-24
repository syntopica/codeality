import semver from 'semver'

import { registryRange } from './registryRange.mjs'

/**
 * An installed range must be able to resolve the version this CLI pins.
 *
 * `baseline-versions.json` is the shipped source of truth: it travels with the
 * CLI, so the check needs no registry call and gives the same answer offline
 * and in CI.
 *
 * The failure this catches is quiet by design. Thirteen repositories sat on
 * `@syntopica/prettier-config@^0.1.2` against a published `0.2.0`, and
 * Renovate cannot close that gap on its own - a caret on a `0.x` line is
 * locked to the minor, so the range has to be widened by hand before any
 * update tool can see the new version at all. Nothing anywhere reported it.
 *
 * A single comparator is behind when its floor is; a union or a hyphen range
 * only when it does not admit the pinned version, since its floor is old on
 * purpose.
 */
export function checkVersionRanges({ deps, versions }) {
  const findings = []

  for (const [name, pinned] of Object.entries(versions)) {
    const installed = deps[name]
    const range = registryRange(name, installed)
    const wanted = registryRange(name, pinned)
    if (!range || !wanted) continue

    const have = semver.minVersion(range)
    const want = semver.minVersion(wanted)
    if (!semver.lt(have, want)) continue
    const admitted = semver.satisfies(want, range)
    if (admitted && /\|\|| - |^\s*\*\s*$/.test(range)) continue

    const stuck = !admitted && want.major === 0 && have.major === 0
    findings.push({
      id: `version:${name}`,
      level: stuck ? 'error' : 'warn',
      message: `${name} ${installed} is behind ${pinned}`,
      detail: stuck
        ? 'A caret on a 0.x line is locked to the minor, so this range can ' +
          'never resolve the pinned version. Widen it by hand; no update tool ' +
          'will do it for you.'
        : admitted
          ? 'Within range - a plain install will pick the newer version up.'
          : 'Another major: the range has to be raised to get it.',
      fix: { kind: 'set-dependency', name, value: pinned },
    })
  }

  return findings
}
