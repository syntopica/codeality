import type { Page } from 'playwright'

import { PAINTED_STATE } from '@/capture/PAINTED_STATE.js'
import type { PaintedState } from '@/capture/PaintedState.js'

export const paintedStateOf = async (
  page: Page,
  main: string,
): Promise<PaintedState> =>
  page.evaluate(`(${PAINTED_STATE})(${JSON.stringify(main)})`)
