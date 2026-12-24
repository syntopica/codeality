import type { AuthConfig } from '@/config/AuthConfig.js'
import { ConfigError } from '@syntopica/gate-kit/ConfigError'

/**
 * The error for a sign-in the site did not accept. A configuration error, so
 * it ends the run: sending the same credentials again on every screen gives the
 * same answer and can lock the account.
 */
export const loginRefused = (auth: AuthConfig): ConfigError =>
  new ConfigError(
    `the sign-in form still shows after it was submitted; check ${auth.usernameEnv} and ${auth.passwordEnv}, and that auth.submitSelector is its submit button`,
  )
