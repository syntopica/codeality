import type { Page } from 'playwright'

import { hashRouteOf } from '@/capture/hashRouteOf.js'
import { hasVisibleLoginForm } from '@/capture/hasVisibleLoginForm.js'
import type { PostedDocument } from '@/capture/PostedDocument.js'
import { samePage } from '@/capture/samePage.js'
import { SETTLE_TIMEOUT_MS } from '@/capture/SETTLE_TIMEOUT_MS.js'
import type { AuthConfig } from '@/config/AuthConfig.js'

/**
 * Whether a submitted sign-in form is there to stay. An app that accepts the
 * sign-in can show its form again for a moment, while the code of the next page
 * loads, so the form is given time to go. A form at an address that is neither
 * where it was sent from nor the login page belongs to the signed-in app.
 */
export const signInFormStays = async (
  page: Page,
  auth: AuthConfig,
  formUrl: string,
  document: PostedDocument,
): Promise<boolean> => {
  const deadline = Date.now() + SETTLE_TIMEOUT_MS
  const isRefusal = async (): Promise<boolean> => {
    const address = page.url()
    const loginUrl = new URL(auth.loginPath, address).href
    const hashRouted = [formUrl, loginUrl].some(
      (at) => hashRouteOf(at) !== null,
    )
    const atSignIn =
      document.shown ||
      samePage(address, formUrl, hashRouted) ||
      samePage(address, loginUrl, hashRouted)
    return atSignIn && (await hasVisibleLoginForm(page, auth))
  }
  while (await isRefusal()) {
    if (Date.now() >= deadline) return true
    await page.waitForTimeout(100)
  }
  return false
}
