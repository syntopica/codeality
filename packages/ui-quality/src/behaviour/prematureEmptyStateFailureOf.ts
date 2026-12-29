import { EMPTY_MESSAGE } from '@/behaviour/EMPTY_MESSAGE.js'
import type { PaintedState } from '@/capture/PaintedState.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Judges what was painted while the data was still on its way against what the
 * data then showed. A screen that stays empty is truly empty, and passes.
 */
export const prematureEmptyStateFailureOf = (
  early: PaintedState,
  late: PaintedState,
): BehaviourFailure | null => {
  const after = new Set(late.lines)
  const before = new Set(early.lines)
  const message = early.lines.find(
    (line) => EMPTY_MESSAGE.test(line) && !after.has(line),
  )
  const filled = late.lines.some((line) => !before.has(line))
  if (!filled || (!message && !early.blank)) return null
  return {
    rule: 'premature-empty-state',
    subject: message ?? 'blank panel',
    message: `while the data is still loading the screen ${message ? `says "${message}"` : 'paints nothing'}, then content replaces it: show a skeleton or a loading state until the answer arrives`,
  }
}
