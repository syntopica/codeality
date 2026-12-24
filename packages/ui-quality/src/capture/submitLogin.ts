import type { Page } from 'playwright'

import { credentialFrom } from '@/capture/credentialFrom.js'
import { firstInSelectorOrder } from '@/capture/firstInSelectorOrder.js'
import { loginRefused } from '@/capture/loginRefused.js'
import { PendingDataRequests } from '@/capture/PendingDataRequests.js'
import { PostedDocument } from '@/capture/PostedDocument.js'
import { requestsEnd } from '@/capture/requestsEnd.js'
import { settleNavigation } from '@/capture/settleNavigation.js'
import { signInFormStays } from '@/capture/signInFormStays.js'
import type { AuthConfig } from '@/config/AuthConfig.js'

/**
 * Fills and submits the sign-in form on the current page, then waits for the
 * password field to go. Waiting for the address to change hung on an app that
 * swaps the form for the workspace without navigating. A form that stays, or
 * that comes back with the answer, was refused.
 */
export const submitLogin = async (
  page: Page,
  auth: AuthConfig,
): Promise<void> => {
  await (
    await firstInSelectorOrder(page, auth.usernameSelector)
  ).fill(credentialFrom(auth.usernameEnv))
  const password = await firstInSelectorOrder(page, auth.passwordSelector)
  await password.fill(credentialFrom(auth.passwordEnv))
  const submit = await firstInSelectorOrder(page, auth.submitSelector)
  const formUrl = page.url()
  const document = new PostedDocument(page)
  const requests = new PendingDataRequests(page)
  try {
    // The password field below is the readiness signal for both SPA and navigation logins.
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- Playwright still waits for navigation by default.
    await submit.click({ noWaitAfter: true })
    await password
      .waitFor({ state: 'hidden', timeout: 30_000 })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'TimeoutError')
          throw loginRefused(auth)
        throw error
      })
    await requestsEnd(page, requests)
    await settleNavigation(page)
    if (await signInFormStays(page, auth, formUrl, document))
      throw loginRefused(auth)
  } finally {
    document.dispose()
    requests.dispose()
  }
}
