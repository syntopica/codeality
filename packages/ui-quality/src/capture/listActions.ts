import type { Page } from 'playwright'

import { LIST_ACTIONS } from '@/capture/LIST_ACTIONS.js'
import type { ListedAction } from '@/capture/ListedAction.js'

export const listActions = async (page: Page): Promise<ListedAction[]> =>
  page.evaluate(`(${LIST_ACTIONS})()`)
