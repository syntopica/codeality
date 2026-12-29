import type { Page } from 'playwright'

import { STRESS_ROWS_SCRIPT } from '@/capture/STRESS_ROWS_SCRIPT.js'
import { STRESS_VALUES } from '@/capture/STRESS_VALUES.js'
import type { StressName } from '@/model/StressName.js'

/** Writes the screen's stress value into its rows; null on a screen with its own data or with nowhere to write it. */
export const stressRows = async (
  page: Page,
  main: string,
  stress: StressName | undefined,
): Promise<string | null> => {
  if (!stress) return null
  const argumentsList = [main, STRESS_VALUES[stress], stress.endsWith('amount')]
  return page.evaluate(
    `(${STRESS_ROWS_SCRIPT})(...${JSON.stringify(argumentsList)})`,
  )
}
