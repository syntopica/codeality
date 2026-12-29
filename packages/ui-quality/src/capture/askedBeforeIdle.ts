import type { Page } from 'playwright'

import { idleWithoutAsking } from '@/capture/idleWithoutAsking.js'

/** Whether a read was asked for before the route went idle; a held read never lets it. */
export const askedBeforeIdle = async (
  page: Page,
  firstAsk: Promise<boolean>,
): Promise<boolean> => Promise.race([firstAsk, idleWithoutAsking(page)])
