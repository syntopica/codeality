import type { Page } from 'playwright'

import { hasVisibleLoginForm } from '@/capture/hasVisibleLoginForm.js'
import { signInFormOf } from '@/capture/signInFormOf.js'
import type { SignInMemory } from '@/capture/SignInMemory.js'
import type { AuthConfig } from '@/config/AuthConfig.js'

/**
 * Whether a form shown in place asks for a session. Without a saved one any
 * sign-in form does. With one, only the form the run signed in through, on a
 * page that did not sign in itself: the app kept its token where the saved
 * state does not reach, such as `sessionStorage`.
 */
export const needsSignIn = async (
  page: Page,
  auth: AuthConfig,
  memory: SignInMemory,
  hasSession: boolean,
): Promise<boolean> => {
  if (!(await hasVisibleLoginForm(page, auth))) return false
  if (!hasSession) return true
  if (memory.signedIn.has(page)) return false
  return (await signInFormOf(page, auth)) === memory.form
}
