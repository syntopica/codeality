import { existsSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

import type { Page } from 'playwright'

import { gotoSettled } from '@/capture/gotoSettled.js'
import { hashRouteOf } from '@/capture/hashRouteOf.js'
import { login } from '@/capture/login.js'
import { needsSignIn } from '@/capture/needsSignIn.js'
import { RESTORE_STORAGE_SCRIPT } from '@/capture/RESTORE_STORAGE_SCRIPT.js'
import type { RouteRequest } from '@/capture/RouteRequest.js'
import { samePage } from '@/capture/samePage.js'
import { saveSession } from '@/capture/saveSession.js'
import { signInFormOf } from '@/capture/signInFormOf.js'
import { submitLogin } from '@/capture/submitLogin.js'
import { UNRESTORABLE_DATABASES_SCRIPT } from '@/capture/UNRESTORABLE_DATABASES_SCRIPT.js'
import { expectConfig } from '@/config/expectConfig.js'

/**
 * Opens a route, signing in when it bounces to the login page or shows the
 * sign-in form in place: either is the only reliable sign that a route needs a
 * session, since the first route of a run may be public. The session is saved
 * for the contexts that follow, and once there is one only a bounce asks for a
 * login: a signed-in page such as "new user" has an email and a password field
 * of its own, and filling it created users with the run's credentials. The one
 * exception is the sign-in form itself coming back on a page that did not sign
 * in, when the saved state does not hold the app's token. A session
 * the project minted itself cannot be renewed here, so either sign stops the run
 * instead of measuring the login page as the route.
 */
export const openRoute = async (
  page: Page,
  path: string,
  { baseUrl, auth, statePath, signIn }: RouteRequest,
): Promise<void> => {
  const url = baseUrl + path
  await gotoSettled(page, url)
  if (!auth) return
  const loginUrl = baseUrl + auth.loginPath
  const hashRouted = [url, loginUrl].some((at) => hashRouteOf(at) !== null)
  if (samePage(url, loginUrl, hashRouted)) return
  const bounced = samePage(page.url(), loginUrl, hashRouted)
  const hasSession = !auth.storageState && existsSync(statePath)
  if (!bounced && !(await needsSignIn(page, auth, signIn, hasSession))) return
  expectConfig(
    !auth.storageState,
    `${path} asked for a sign-in: the session in auth.storageState ${statePath} has expired; mint it again`,
  )
  if (bounced) await login(page, baseUrl, auth)
  else {
    signIn.form = await signInFormOf(page, auth)
    await submitLogin(page, auth)
  }
  signIn.signedIn.add(page)
  mkdirSync(dirname(statePath), { recursive: true })
  // The saved session must not carry this route's seeded entries to the others;
  // opening the route again writes them back.
  await page.evaluate(RESTORE_STORAGE_SCRIPT)
  // A database that would come back corrupted is left out: the contexts that
  // follow start without it and sign in again if the app needs it.
  const unrestorable = await page.evaluate<string[] | null>(
    UNRESTORABLE_DATABASES_SCRIPT,
  )
  await saveSession(page, statePath, unrestorable)
  await gotoSettled(page, url)
}
