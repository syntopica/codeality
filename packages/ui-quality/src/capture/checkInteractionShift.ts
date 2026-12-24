import type { Page } from 'playwright'

import { interactionShiftFailureOf } from '@/behaviour/interactionShiftFailureOf.js'
import { checkTabInteractionShift } from '@/capture/checkTabInteractionShift.js'
import { frameHeightOf } from '@/capture/frameHeightOf.js'
import { heightsAcrossOptions } from '@/capture/heightsAcrossOptions.js'
import { MAX_TOGGLE_GROUPS } from '@/capture/MAX_TOGGLE_GROUPS.js'
import { MAX_TOGGLE_OPTIONS } from '@/capture/MAX_TOGGLE_OPTIONS.js'
import { pressedStatesOf } from '@/capture/pressedStatesOf.js'
import { restorePressedStates } from '@/capture/restorePressedStates.js'
import { TOGGLE_GROUP } from '@/capture/TOGGLE_GROUP.js'
import { TOGGLE_OPTION } from '@/capture/TOGGLE_OPTION.js'
import { toggleGroupLabelOf } from '@/capture/toggleGroupLabelOf.js'
import type { BehaviourFailure } from '@/model/BehaviourFailure.js'

/**
 * Presses every option of each toggle group in the main region and checks
 * the bar around it keeps its height, then puts every option back as it was,
 * so the checks that follow see the page unchanged. A group whose options
 * cannot be pressed is skipped: the click rules own that failure.
 */
export const checkInteractionShift = async (
  page: Page,
  main: string,
): Promise<BehaviourFailure[]> => {
  const failures: BehaviourFailure[] = []
  const groups = page.locator(main).first().locator(TOGGLE_GROUP)
  const count = Math.min(await groups.count(), MAX_TOGGLE_GROUPS)
  for (let index = 0; index < count; index += 1) {
    const group = groups.nth(index)
    const options = group.locator(TOGGLE_OPTION)
    const total = Math.min(await options.count(), MAX_TOGGLE_OPTIONS)
    if (total < 2) continue
    const pressed = await pressedStatesOf(options)
    const heights = await heightsAcrossOptions(page, options, total, async () =>
      frameHeightOf(page, main, index),
    ).catch(() => [])
    await restorePressedStates(page, options, pressed).catch(() => undefined)
    const subject = await toggleGroupLabelOf(group, options)
    const failure = interactionShiftFailureOf(subject, heights)
    if (failure) failures.push(failure)
  }
  failures.push(
    ...(await checkTabInteractionShift(page, main, MAX_TOGGLE_GROUPS - count)),
  )
  return failures
}
