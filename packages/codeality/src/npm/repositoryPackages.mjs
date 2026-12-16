/**
 * The catalog packages that serve the git repository rather than a project:
 * the hook manager and what the commit-msg hook runs. A project nested below
 * the repository root does not owe them; the root's hooks cover it, and the
 * repository-level `hooks` check reports when they do not.
 */
export const REPOSITORY_PACKAGES = new Set([
  'lefthook',
  '@commitlint/cli',
  '@commitlint/config-conventional',
])
