import type { Page } from 'playwright'

import { SCREEN_PARTS } from '@/capture/SCREEN_PARTS.js'
import type { ScreenParts } from '@/model/ScreenParts.js'

export const screenPartsOf = async (
  page: Page,
  main: string,
): Promise<ScreenParts> =>
  page.evaluate(`(${SCREEN_PARTS})(${JSON.stringify(main)})`)
