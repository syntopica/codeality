/**
 * Legacy waiver ids that also waive a newer check covering the same
 * concern, so an owner decision already written down keeps holding:
 * `ci-workflow` ("nothing runs CI on push, on purpose") is what ci:trigger
 * reports.
 */
export const WAIVER_ALIASES = {
  'ci:trigger': ['ci-workflow'],
}
