import { posix } from 'node:path'

import { expandMemberGlob } from './expandMemberGlob.mjs'
import { isUnderPath } from './isUnderPath.mjs'

/**
 * The member directories of a Cargo workspace, relative to its root, read as
 * Cargo reads them: `members` are globs, `exclude` holds plain paths that also
 * cover what is below them, and a member written out in full is not excluded.
 */
export async function workspaceMembers(root, { members = [], exclude = [] }) {
  const found = new Set()
  for (const member of members) {
    const segments = posix
      .normalize(member)
      .split('/')
      .filter(Boolean)
      .filter((part, index, all) => part !== '**' || all[index - 1] !== '**')
    // `../**` would walk whatever is around the repository.
    if (segments[0] === '..' && segments.includes('**')) continue
    for (const path of await expandMemberGlob(root, segments)) found.add(path)
  }
  return [...found]
    .filter(
      (member) => isUnderPath(member, members) || !isUnderPath(member, exclude),
    )
    .sort()
}
