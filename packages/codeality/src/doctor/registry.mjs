import { librariesCheck } from '../checks/npm/librariesCheck.mjs'
import { lockfileCheck } from '../checks/npm/lockfileCheck.mjs'
import { legacyChecks } from './legacyChecks.mjs'

/**
 * The ordered check descriptors `doctor` runs for one ecosystem: today's
 * conformance checks first (parity), then the doctor-only ones. Every check
 * is imported here explicitly; there is no discovery by file name.
 */
export function checksFor(ecosystem) {
  const added = {
    npm: [librariesCheck, lockfileCheck],
  }
  return [...legacyChecks(ecosystem), ...(added[ecosystem] ?? [])]
}
