/**
 * The scaffolded files that are read at the repository root only (git hooks,
 * commit messages, Renovate). Install never creates them inside a project
 * nested below the root, where nothing would load them.
 */
export const REPOSITORY_FILES = new Set([
  'commitlint.config.mjs',
  'lefthook.yml',
  'renovate.json',
])
