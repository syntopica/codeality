import { posix } from 'node:path'

import { matchActionRefs } from './matchActionRefs.mjs'

/** The directories of the local actions a workflow or an action uses. */
export function localActionRefs(text) {
  return matchActionRefs(text)
    .filter(({ ref }) => ref.startsWith('./'))
    .map(({ ref }) => posix.join(ref, '.'))
}
