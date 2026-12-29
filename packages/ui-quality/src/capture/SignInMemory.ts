import type { Page } from 'playwright'

/** What a run knows about the sign-in form an app shows in place. */
export type SignInMemory = {
  /** The form first signed in through, or null when none was shown in place. */
  form: string | null
  /** The pages that signed in themselves, and so hold the session. */
  signedIn: WeakSet<Page>
}
