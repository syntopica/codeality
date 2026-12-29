import type { Page } from 'playwright'

import type { SelectedRow } from '@/behaviour/SelectedRow.js'
import { TICKED_ROWS } from '@/capture/TICKED_ROWS.js'

export const tickedRowsOf = async (
  page: Page,
  count: number,
): Promise<SelectedRow[]> => page.evaluate(`(${TICKED_ROWS})(${String(count)})`)
