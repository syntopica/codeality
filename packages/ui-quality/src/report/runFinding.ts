import type { Finding } from '@/model/Finding.js'
import { fingerprintFinding } from '@/model/fingerprintFinding.js'
import type { RawFinding } from '@/model/RawFinding.js'
import type { Screen } from '@/model/Screen.js'
import { toFinding } from '@/report/toFinding.js'

/**
 * A finding of the whole run, shown at the first screen that has it. That
 * screen changes with the configured or selected routes, so the fingerprint
 * leaves its route and scheme out and a baseline keeps knowing the finding.
 */
export const runFinding = (raw: RawFinding, first: Screen): Finding => ({
  ...toFinding(raw, first),
  fingerprint: fingerprintFinding(raw.rule, '*', '*', raw.identity),
})
