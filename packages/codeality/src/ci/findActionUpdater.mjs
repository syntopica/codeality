import { parse } from 'yaml'

import { readProjectFile } from '../config/readProjectFile.mjs'
import { RENOVATE_FILES } from '../scaffold/renovateFiles.mjs'

/**
 * What updates the pinned actions of a repository: `{ active, config }`, where
 * `active` is true with Renovate or a github-actions entry in Dependabot, and
 * `config` is the Dependabot file there is, or null.
 */
export async function findActionUpdater(root) {
  for (const path of RENOVATE_FILES) {
    if ((await readProjectFile(root, path)) !== null) {
      return { active: true, config: null }
    }
  }
  for (const path of ['.github/dependabot.yml', '.github/dependabot.yaml']) {
    const text = await readProjectFile(root, path)
    if (text === null) continue
    const active = (parse(text)?.updates ?? []).some(
      (entry) => entry['package-ecosystem'] === 'github-actions',
    )
    return { active, config: path }
  }
  return { active: false, config: null }
}
