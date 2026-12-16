import { readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'

/**
 * The member directories of a Cargo workspace, relative to its root. A
 * trailing `*` is expanded one level, which is how Cargo workspaces are
 * written; members that are excluded are left out.
 */
export async function workspaceMembers(root, { members = [], exclude = [] }) {
  const found = []
  for (const member of members) {
    if (!member.endsWith('/*')) {
      found.push(member)
      continue
    }
    const parent = member.slice(0, -2)
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a directory the project's own Cargo.toml names
    const entries = await readdir(resolve(root, parent), {
      withFileTypes: true,
    }).catch(() => [])
    found.push(
      ...entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => join(parent, entry.name)),
    )
  }
  return found.filter((member) => !exclude.includes(member)).sort()
}
