import type { Page } from 'playwright'

import type { DisruptedReading } from '@/capture/DisruptedReading.js'
import { failureMessageOf } from '@/capture/failureMessageOf.js'
import { MESSAGE_LINGER_MS } from '@/capture/MESSAGE_LINGER_MS.js'
import { STILL_SHOWN } from '@/capture/STILL_SHOWN.js'
import type { SubmittedForm } from '@/capture/SubmittedForm.js'

/**
 * Reads where a failed submit was told and, when asked, whether the message is
 * still there after the time it takes to read it.
 */
export const readFailureFeedback = async (
  page: Page,
  { subject, before, button }: SubmittedForm,
  enabled: string[],
): Promise<DisruptedReading> => {
  const message = await failureMessageOf(page, before, button)
  if (!message) return { behaviour: [] }
  const { line, place: failurePlace } = message
  if (!enabled.includes('action-feedback-vanishes'))
    return { behaviour: [], failurePlace }
  await page.waitForTimeout(MESSAGE_LINGER_MS)
  if (await page.evaluate(`(${STILL_SHOWN})(${JSON.stringify(line)})`))
    return { behaviour: [], failurePlace }
  return {
    failurePlace,
    behaviour: [
      {
        rule: 'action-feedback-vanishes',
        subject,
        message: `the failure message "${line}" is gone within ${String(MESSAGE_LINGER_MS / 1000)}s: keep it until it is read or dismissed`,
      },
    ],
  }
}
