import semver from 'semver'

import { rangesAskedFor } from '../../npm/rangesAskedFor.mjs'
import { readImporters } from '../../npm/readImporters.mjs'
import { readInstalledManifests } from '../../npm/readInstalledManifests.mjs'
import { readOverrides } from '../../npm/readOverrides.mjs'
import { staysUnder } from '../../npm/staysUnder.mjs'

const { minVersion, satisfies, validRange } = semver

/**
 * An override with a floor (`^1.2.3`, `~1.2.3`, `>=1.2.3`) that no longer does
 * anything: every range it changes already admits the floor, so the lockfile
 * alone can hold the fixed version, or no installed package asks for a version
 * it changes. One that names no version in its selector also has to leave every
 * range under its ceiling. An exact value may be there to keep one copy, so it
 * is left alone, and so is any override with a range that is not semver. It needs the
 * installed packages, because the lockfile drops the ranges an override hides.
 */
export const overridesCheck = {
  id: 'npm:overrides',
  ecosystem: 'npm',
  scope: 'project',
  description:
    'No override in pnpm-workspace.yaml outlives its reason: some installed package still asks for a range that excludes the version the override sets as a floor.',
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    const root = ctx.project.abs
    const overrides = (await readOverrides(root)).filter(
      ({ value }) => /^(?:\^|~|>=)/.test(value) && validRange(value),
    )
    if (!overrides.length) return []
    const installed = await readInstalledManifests(root)
    if (!installed) return []
    const importers = await readImporters(root)
    // The development dependencies of an installed package are not installed.
    const manifests = [
      ...importers.map(({ manifest }) => manifest),
      ...installed.map((manifest) => ({
        ...manifest,
        devDependencies: undefined,
      })),
    ]
    return overrides.flatMap((override) => {
      const { selector, value, name, line } = override
      const floor = minVersion(value).version
      const asked = [...new Set(rangesAskedFor(override, manifests))].sort()
      // A selector with a range only raises a floor. Without one the value
      // also holds back newer versions, which the lockfile cannot do.
      const redundant = asked.every(
        (range) =>
          validRange(range) &&
          satisfies(floor, range) &&
          (override.range || staysUnder(range, floor, value)),
      )
      if (!redundant) return []
      return [
        {
          id: 'npm:overrides',
          subject: selector,
          level: 'info',
          evidence: [{ path: 'pnpm-workspace.yaml', line }],
          actual: asked.length
            ? `redundant: every range asked for (${asked.join(', ')}) already admits ${floor}`
            : 'unused: no installed package asks for a version it changes',
          detail: `Remove it, run pnpm install, and confirm with pnpm why ${name} and the audit that the vulnerable version did not return.`,
        },
      ]
    })
  },
}
