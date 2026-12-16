import { parse } from 'yaml'

import { readProjectFile } from '../config/readProjectFile.mjs'

// pnpm's own default, and what the templates set.
const DEFAULT = 1440

/**
 * How old, in minutes, a release has to be before the project's package
 * manager takes it: `minimumReleaseAge` of its pnpm-workspace.yaml.
 */
export async function readMinimumReleaseAge(root) {
  const text = await readProjectFile(root, 'pnpm-workspace.yaml')
  const age = text === null ? null : parse(text)?.minimumReleaseAge
  return Number.isFinite(age) ? age : DEFAULT
}
