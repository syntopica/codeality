import { parse } from 'yaml'

import { readProjectFile } from '../config/readProjectFile.mjs'
import { findPackageManager } from './findPackageManager.mjs'
import { inProject } from './inProject.mjs'

const HOOK_FILES = ['.pnpmfile.mjs', '.pnpmfile.cjs']
// The config dependencies whose pnpmfile pnpm loads by itself.
const PLUGIN = /^(?:(?:@[^/]+\/)?pnpm-plugin-|@pnpm\/plugin-)/
// The same settings in .npmrc, which pnpm 10 still reads.
const NPMRC = /^\s*["']?(?:global-)?pnpmfile\b/m

/**
 * The file that makes pnpm run the repository's own code on every command in
 * `project`, or null: a pnpmfile in the project or a directory above it, or
 * the settings file there that names one or a pnpm plugin. `--ignore-scripts`
 * does not turn that code off. Null for a project of another manager. It
 * decides what to report, not what is safe: runCommand turns pnpmfiles off.
 */
export async function findPnpmfile(root, project) {
  if ((await findPackageManager(root, project)).name !== 'pnpm') return null
  const parts = project === '.' ? [] : project.split('/')
  for (let depth = parts.length; depth >= 0; depth -= 1) {
    const directory = parts.slice(0, depth).join('/') || '.'
    const at = (name) => inProject(directory, name)
    for (const name of HOOK_FILES) {
      if ((await readProjectFile(root, at(name))) !== null) return at(name)
    }
    const workspace = await readProjectFile(root, at('pnpm-workspace.yaml'))
    const settings = workspace === null ? null : parse(workspace)
    const plugins = Object.keys(settings?.configDependencies ?? {})
    if (
      settings?.pnpmfile ||
      settings?.globalPnpmfile ||
      plugins.some((name) => PLUGIN.test(name))
    ) {
      return at('pnpm-workspace.yaml')
    }
    const npmrc = await readProjectFile(root, at('.npmrc'))
    if (NPMRC.test(npmrc ?? '')) return at('.npmrc')
  }
  return null
}
