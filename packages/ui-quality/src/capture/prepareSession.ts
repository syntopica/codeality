import { assertCredentials } from '@/capture/assertCredentials.js'
import { forgetCachedSession } from '@/capture/forgetCachedSession.js'
import type { RunSession } from '@/capture/RunSession.js'
import { statePathOf } from '@/capture/statePathOf.js'
import type { AuthConfig } from '@/config/AuthConfig.js'

/** The session of a run: its file checked and cleared before the browser starts. */
export const prepareSession = (
  root: string,
  auth: AuthConfig | null,
  assertSession: boolean,
): RunSession => {
  const statePath = statePathOf(root, auth)
  if (assertSession) assertCredentials(auth, statePath)
  forgetCachedSession(auth, statePath)
  return { statePath, signIn: { form: null, signedIn: new WeakSet() } }
}
