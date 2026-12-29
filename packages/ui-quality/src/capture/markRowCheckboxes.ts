import type { Page } from 'playwright'

import { MARK_ROW_CHECKBOXES } from '@/capture/MARK_ROW_CHECKBOXES.js'
import type { RowCheckboxes } from '@/capture/RowCheckboxes.js'

export const markRowCheckboxes = async (
  page: Page,
  main: string,
): Promise<RowCheckboxes> =>
  page.evaluate(`(${MARK_ROW_CHECKBOXES})(${JSON.stringify(main)})`)
