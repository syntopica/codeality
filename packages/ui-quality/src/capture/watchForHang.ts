import type { Page } from 'playwright'

import type { HangWatch } from '@/capture/HangWatch.js'
import { leaveHungPage } from '@/capture/leaveHungPage.js'
import { pageAnswers } from '@/capture/pageAnswers.js'

/**
 * Asks the page for an answer every few seconds and leaves it when none comes
 * within the limit. Playwright gives `evaluate` no timeout, so a page whose
 * script never yields holds whoever waits for it for ever; leaving destroys
 * its document, and the call that was waiting fails.
 */
export const watchForHang = (page: Page, limitMs: number): HangWatch => {
  let hung = false
  let stopped = false
  let asking = false
  let leaving: Promise<unknown> = Promise.resolve()
  const ask = async (): Promise<void> => {
    if (asking) return
    asking = true
    const answered = await pageAnswers(page, limitMs)
    if (!answered && !stopped) {
      hung = true
      // Settled either way: a browser closed meanwhile fails the work itself.
      leaving = Promise.allSettled([leaveHungPage(page)])
      await leaving
    }
    asking = false
  }
  const timer = setInterval(() => void ask(), 2000)
  return {
    hung: () => hung,
    stop: async () => {
      stopped = true
      clearInterval(timer)
      await leaving
    },
  }
}
