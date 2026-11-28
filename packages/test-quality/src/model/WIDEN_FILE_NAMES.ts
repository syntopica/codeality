/**
 * File names whose change can reach every test without an import: the test
 * runner's own configuration and setup, dependency manifests and lockfiles,
 * compiler settings. Matched against the base name, wherever the file is.
 */
export const WIDEN_FILE_NAMES = [
  'vitest.config.*',
  'vitest.workspace.*',
  'vitest.setup.*',
  'vite.config.*',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'package-lock.json',
  'yarn.lock',
  'bun.lock',
  '.npmrc',
  'tsconfig*.json',
  '.env*',
]
