import { highestReleaseTag } from './highestReleaseTag.mjs'
import { readActionTags } from './readActionTags.mjs'

/**
 * The highest stable release tag of a GitHub action and the commit it points
 * at, as `{ version, commit }`.
 */
export async function fetchActionLatest(name, options) {
  const commits = await readActionTags(name, options)
  const version = highestReleaseTag([...commits.keys()])
  if (!version) throw new Error(`${name} has no release tag`)
  return { version, commit: commits.get(version) }
}
