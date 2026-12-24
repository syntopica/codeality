import type { Page } from 'playwright'

import { firstInSelectorOrder } from '@/capture/firstInSelectorOrder.js'
import type { AuthConfig } from '@/config/AuthConfig.js'

/**
 * Whether the page shows the sign-in form itself. A single-page app can render
 * it in place at any address, so the address never bounces to the login path.
 * A password field alone is not one: a signed-in account page that changes
 * the password has one and no username field, and filling it as a login timed
 * out the whole route. Nor is a form that asks for a new password, such as a
 * sign-up page.
 */
export const hasVisibleLoginForm = async (
  page: Page,
  auth: AuthConfig,
): Promise<boolean> => {
  const password = await firstInSelectorOrder(page, auth.passwordSelector)
  if (!(await password.isVisible())) return false
  // Counted, not read with getAttribute, which waited 30 seconds and failed the
  // capture when the form went away between the two reads.
  const asksForNew = password.and(
    page.locator('[autocomplete*="new-password"]'),
  )
  if ((await asksForNew.count()) > 0) return false
  const username = await firstInSelectorOrder(page, auth.usernameSelector)
  return username.isVisible()
}
