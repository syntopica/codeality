import { inProject } from './inProject.mjs'

const NAMES = [
  'package.json',
  'pnpm-lock.yaml',
  'package-lock.json',
  'npm-shrinkwrap.json',
  'yarn.lock',
  'bun.lock',
  'bun.lockb',
]

/**
 * The files a package-manager command run in `project` may rewrite: the
 * manifest and every lockfile name, in the project and in each directory
 * above it up to the repository root, where a workspace keeps its lock. Other
 * ecosystems pass their own `names`.
 */
export function lockfilesOf(project, names = NAMES) {
  const parts = project === '.' ? [] : project.split('/')
  const paths = []
  for (let depth = parts.length; depth >= 0; depth -= 1) {
    const directory = parts.slice(0, depth).join('/') || '.'
    paths.push(...names.map((name) => inProject(directory, name)))
  }
  return paths
}
