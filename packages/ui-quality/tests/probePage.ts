import { probeSource } from '@/capture/probeSource.js'
import type { ProbeResult } from '@/model/ProbeResult.js'
import type { Page } from 'playwright'

/** What the probe reads of a page holding `html`, once `prepare` has run on it. */
export const probePage = async (
  page: Page,
  html: string,
  prepare = '',
): Promise<ProbeResult> => {
  await page.setContent(html)
  if (prepare) await page.evaluate(prepare)
  return page.evaluate<ProbeResult>(`(${probeSource()})('main')`)
}
