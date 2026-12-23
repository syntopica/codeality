import { ciGatesCheck } from '../checks/ci/ciGatesCheck.mjs'
import { ciTriggerCheck } from '../checks/ci/ciTriggerCheck.mjs'
import { gateCalledCheck } from '../checks/ci/gateCalledCheck.mjs'
import { dartConfigCheck } from '../checks/dart/dartConfigCheck.mjs'
import { goConfigCheck } from '../checks/go/goConfigCheck.mjs'
import { hooksCheck } from '../checks/hooks/hooksCheck.mjs'
import { migrationsCheck } from '../checks/migrationsCheck.mjs'
import { configCheck } from '../checks/npm/configCheck.mjs'
import { eslintOverridesCheck } from '../checks/npm/eslintOverridesCheck.mjs'
import { eslintPresetsCheck } from '../checks/npm/eslintPresetsCheck.mjs'
import { librariesCheck } from '../checks/npm/librariesCheck.mjs'
import { lockfileCheck } from '../checks/npm/lockfileCheck.mjs'
import { overridesCheck } from '../checks/npm/overridesCheck.mjs'
import { tsconfigStrictnessCheck } from '../checks/npm/tsconfigStrictnessCheck.mjs'
import { pythonConfigCheck } from '../checks/python/pythonConfigCheck.mjs'
import { backlogFormattersCheck } from '../checks/repository/backlogFormattersCheck.mjs'
import { instructionCommandsCheck } from '../checks/repository/instructionCommandsCheck.mjs'
import { renovateCheck } from '../checks/repository/renovateCheck.mjs'
import { shipCheck } from '../checks/repository/shipCheck.mjs'
import { rustConfigCheck } from '../checks/rust/rustConfigCheck.mjs'
import { swiftConfigCheck } from '../checks/swift/swiftConfigCheck.mjs'
import { toolFreshnessCheck } from '../checks/toolFreshnessCheck.mjs'
import { actionPinsCheck } from '../checks/workflows/actionPinsCheck.mjs'
import { actionUpdaterCheck } from '../checks/workflows/actionUpdaterCheck.mjs'
import { pnpmVersionCheck } from '../checks/workflows/pnpmVersionCheck.mjs'
import { workflowPermissionsCheck } from '../checks/workflows/workflowPermissionsCheck.mjs'
import { zizmorCheck } from '../checks/workflows/zizmorCheck.mjs'
import { legacyChecks } from './legacyChecks.mjs'

/**
 * The ordered check descriptors `doctor` runs for one ecosystem (`repo` for
 * the repository-level ones, such as hooks): today's
 * conformance checks first (parity), then the doctor-only ones. Every check
 * is imported here explicitly; there is no discovery by file name.
 */
export function checksFor(ecosystem) {
  if (ecosystem === 'repo') {
    return [
      hooksCheck,
      renovateCheck,
      backlogFormattersCheck,
      instructionCommandsCheck,
      shipCheck,
      actionPinsCheck,
      workflowPermissionsCheck,
      actionUpdaterCheck,
      pnpmVersionCheck,
      zizmorCheck(),
    ]
  }
  const added = {
    npm: [
      librariesCheck,
      lockfileCheck,
      overridesCheck,
      ciTriggerCheck,
      ciGatesCheck,
      eslintPresetsCheck,
      eslintOverridesCheck,
      configCheck,
      tsconfigStrictnessCheck,
      migrationsCheck,
    ],
    python: [toolFreshnessCheck('python'), pythonConfigCheck],
    dart: [
      toolFreshnessCheck('dart'),
      gateCalledCheck('dart'),
      dartConfigCheck,
    ],
    go: [toolFreshnessCheck('go'), gateCalledCheck('go'), goConfigCheck],
    swift: [
      toolFreshnessCheck('swift'),
      gateCalledCheck('swift'),
      swiftConfigCheck,
    ],
    rust: [toolFreshnessCheck('rust'), rustConfigCheck],
  }
  // ci:gates supersedes the legacy gate coverage, which read workflow text
  // without triggers and could not see inline gates; create-baseline --check
  // keeps the legacy one. The repository-level `hooks` check supersedes the
  // legacy installed-hook test, which reported the same gap a second time, and
  // `workflow:pins` the action pins, which only an adopted project had.
  const replaced = new Set([
    'npm:gate-coverage',
    'npm:hooks-installed',
    'npm:action-pins',
  ])
  return [
    ...legacyChecks(ecosystem).filter((check) => !replaced.has(check.id)),
    ...(added[ecosystem] ?? []),
  ]
}
