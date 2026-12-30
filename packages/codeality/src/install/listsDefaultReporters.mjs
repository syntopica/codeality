import semver from 'semver'

import { registryRange } from '../conformance/registryRange.mjs'

/**
 * Whether the Vitest of a project fills `configDefaults.reporters`, as 5 does.
 * Before it the list is empty, and one with only the slow-tests reporter would
 * hide the results. A project without Vitest gets a current one.
 */
export function listsDefaultReporters(declared) {
  if (declared == null) return true
  const range = registryRange('vitest', declared)
  return Boolean(range) && semver.minVersion(range).major >= 5
}
