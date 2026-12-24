import { CAPTURE_FAILED } from '@/check/CAPTURE_FAILED.js'
import type { Finding } from '@/model/Finding.js'

export const isCaptureFailure = (finding: Finding): boolean =>
  finding.rule === CAPTURE_FAILED
