import type { Page } from 'playwright'

import { BAR_ACTIONS } from '@/capture/BAR_ACTIONS.js'

export const barActionsOf = async (page: Page): Promise<string[]> =>
  page.evaluate(`(${BAR_ACTIONS})()`)
