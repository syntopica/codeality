import type { Page } from 'playwright'

import { firstInSelectorOrder } from '@/capture/firstInSelectorOrder.js'
import { SIGN_IN_FORM_SCRIPT } from '@/capture/SIGN_IN_FORM_SCRIPT.js'
import type { AuthConfig } from '@/config/AuthConfig.js'

/**
 * What identifies the sign-in form on the page: its fields and the text of its
 * submit button. A form of the app, such as "new user", differs in one of them.
 */
export const signInFormOf = async (
  page: Page,
  auth: AuthConfig,
): Promise<string> => {
  const password = await firstInSelectorOrder(page, auth.passwordSelector)
  const fields = await password.evaluate(SIGN_IN_FORM_SCRIPT)
  const submit = await firstInSelectorOrder(page, auth.submitSelector)
  const text =
    (await submit.count()) > 0
      ? (await submit.innerText()) || (await submit.getAttribute('value'))
      : null
  return JSON.stringify([fields, text])
}
