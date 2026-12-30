import { writeFileSync } from 'node:fs'

import type { Page } from 'playwright'

import type { SavedOrigin } from '@/capture/SavedOrigin.js'

/**
 * Writes the page's session to a storageState file, leaving out the named
 * IndexedDB databases of the page's origin. Null leaves every IndexedDB out.
 */
export const saveSession = async (
  page: Page,
  statePath: string,
  unrestorable: string[] | null,
): Promise<void> => {
  const context = page.context()
  // A database that cannot be read stops the whole export, though the page's
  // own check names it: the session is then saved without any.
  const state = await context
    .storageState({ indexedDB: unrestorable !== null })
    .catch(async () => context.storageState())
  const { origin } = new URL(page.url())
  // Playwright's types leave `indexedDB` out of the state it returns.
  const origins: SavedOrigin[] = state.origins
  for (const saved of origins)
    if (saved.origin === origin && saved.indexedDB)
      saved.indexedDB = saved.indexedDB.filter(
        ({ name }) => !unrestorable?.includes(name),
      )
  writeFileSync(statePath, JSON.stringify(state, null, 2))
}
