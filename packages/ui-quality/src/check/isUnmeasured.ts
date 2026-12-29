import { CAPTURE_FAILED } from '@/check/CAPTURE_FAILED.js'
import type { Finding } from '@/model/Finding.js'

/** A screen that did not load, or whose accessibility audit never finished. */
export const isUnmeasured = (finding: Finding): boolean =>
  finding.rule === CAPTURE_FAILED || finding.rule === 'a11y/axe-timeout'
