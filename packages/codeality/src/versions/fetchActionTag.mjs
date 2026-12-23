import { highestReleaseTag } from './highestReleaseTag.mjs'
import { readActionTags } from './readActionTags.mjs'

/**
 * The commit the tag of an `owner/repo@tag` action points at now, as
 * `{ version, commit }`. `version` is the release at that commit, so `v4`
 * reads as `v4.3.1`, or the tag itself when no release is there.
 */
export async function fetchActionTag(ref, options) {
  const at = ref.lastIndexOf('@')
  const tag = ref.slice(at + 1)
  const commits = await readActionTags(ref.slice(0, at), options)
  const commit = commits.get(tag)
  if (!commit) throw new Error(`${ref} is not a tag`)
  const same = [...commits.keys()].filter(
    (name) => commits.get(name) === commit,
  )
  return { version: highestReleaseTag(same) ?? tag, commit }
}
