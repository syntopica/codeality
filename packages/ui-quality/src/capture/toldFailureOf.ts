import type { Page } from 'playwright'

import type { DisruptedReading } from '@/capture/DisruptedReading.js'
import type { PressedForm } from '@/capture/PressedForm.js'
import { readFailureFeedback } from '@/capture/readFailureFeedback.js'
import { settlePage } from '@/capture/settlePage.js'

/**
 * Reads how a failure the user was told of looks, when a rule asks for it and
 * the screen that sent the write is still the one shown.
 */
export const toldFailureOf = async (
  page: Page,
  form: PressedForm,
  enabled: string[],
): Promise<DisruptedReading> => {
  const { button, url, ...submitted } = form
  const wanted = enabled.some((id) => id.startsWith('action-feedback-'))
  if (!wanted || !button || page.url() !== url) return { behaviour: [] }
  await settlePage(page)
  return readFailureFeedback(page, { ...submitted, button }, enabled)
}
