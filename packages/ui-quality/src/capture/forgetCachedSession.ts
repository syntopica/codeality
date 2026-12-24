import { rmSync } from 'node:fs'
import { env } from 'node:process'

import type { AuthConfig } from '@/config/AuthConfig.js'

/**
 * Drops the session an earlier run saved, when this run can sign in again. From
 * then on a saved session means one made in this run, which is what tells a
 * signed-in page with its own email and password fields from an app that shows
 * its sign-in form in place because the session has expired.
 */
export const forgetCachedSession = (
  auth: AuthConfig | null,
  statePath: string,
): void => {
  if (!auth || auth.storageState) return
  if (env[auth.usernameEnv] && env[auth.passwordEnv])
    rmSync(statePath, { force: true })
}
