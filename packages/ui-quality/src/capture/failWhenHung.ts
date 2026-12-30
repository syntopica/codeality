import type { Page } from 'playwright'

import { watchForHang } from '@/capture/watchForHang.js'

/**
 * The outcome of some work with a page, or an error when the page stopped
 * answering for the given time meanwhile: what was read after that is not of
 * the page that was asked for.
 */
export const failWhenHung = async <T>(
  page: Page,
  limitMs: number,
  work: () => Promise<T>,
): Promise<T> => {
  const watch = watchForHang(page, limitMs)
  const [outcome] = await Promise.allSettled([work()])
  await watch.stop()
  if (watch.hung())
    throw new Error(
      `the page stopped responding for ${String(limitMs)} ms; a script on it never yields`,
    )
  if (outcome.status === 'rejected') throw outcome.reason
  return outcome.value
}
