import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'

// The package manager whose lockfile is nearest, so a member of a workspace
// finds the one at the root. pnpm wins a directory that holds both.
export function detectAuditPackageManager(directory) {
  for (let current = directory; ; current = dirname(current)) {
    /* eslint-disable security/detect-non-literal-fs-filename -- Lockfile names under the project's own folders. */
    if (existsSync(join(current, 'pnpm-lock.yaml'))) return 'pnpm'
    if (existsSync(join(current, 'bun.lock'))) return 'bun'
    if (existsSync(join(current, 'bun.lockb'))) return 'bun'
    /* eslint-enable security/detect-non-literal-fs-filename */
    if (dirname(current) === current) return 'pnpm'
  }
}
