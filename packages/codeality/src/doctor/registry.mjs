import { ciGatesCheck } from '../checks/ci/ciGatesCheck.mjs'
import { ciTriggerCheck } from '../checks/ci/ciTriggerCheck.mjs'
import { hooksCheck } from '../checks/hooks/hooksCheck.mjs'
import { migrationsCheck } from '../checks/migrationsCheck.mjs'
import { eslintOverridesCheck } from '../checks/npm/eslintOverridesCheck.mjs'
import { eslintPresetsCheck } from '../checks/npm/eslintPresetsCheck.mjs'
import { librariesCheck } from '../checks/npm/librariesCheck.mjs'
import { lockfileCheck } from '../checks/npm/lockfileCheck.mjs'
import { toolFreshnessCheck } from '../checks/toolFreshnessCheck.mjs'
import { legacyChecks } from './legacyChecks.mjs'

/**
 * The ordered check descriptors `doctor` runs for one ecosystem (`repo` for
 * the repository-level ones, such as hooks): today's
 * conformance checks first (parity), then the doctor-only ones. Every check
 * is imported here explicitly; there is no discovery by file name.
 */
export function checksFor(ecosystem) {
  if (ecosystem === 'repo') return [hooksCheck]
  const added = {
    npm: [
      librariesCheck,
      lockfileCheck,
      ciTriggerCheck,
      ciGatesCheck,
      eslintPresetsCheck,
      eslintOverridesCheck,
      migrationsCheck,
    ],
    python: [toolFreshnessCheck('python')],
    dart: [toolFreshnessCheck('dart')],
    go: [toolFreshnessCheck('go')],
    swift: [toolFreshnessCheck('swift')],
    rust: [toolFreshnessCheck('rust')],
  }
  // ci:gates supersedes the legacy gate coverage, which read workflow text
  // without triggers and could not see inline gates; create-baseline --check
  // keeps the legacy one. The repository-level `hooks` check supersedes the
  // legacy installed-hook test, which reported the same gap a second time.
  const replaced = new Set(['npm:gate-coverage', 'npm:hooks-installed'])
  return [
    ...legacyChecks(ecosystem).filter((check) => !replaced.has(check.id)),
    ...(added[ecosystem] ?? []),
  ]
}
