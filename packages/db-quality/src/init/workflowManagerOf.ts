import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { declaredManager } from '@/init/declaredManager.js'
import { LOCKFILE_MANAGERS } from '@/init/LOCKFILE_MANAGERS.js'
import type { WorkflowManager } from '@/init/WorkflowManager.js'

// Every install step is a frozen one, so only a manager whose lockfile is
// there can run it. The packageManager field decides between two lockfiles.
/** The manager whose lockfile the project has; pnpm when it has none. */
export const workflowManagerOf = (root: string): WorkflowManager => {
  const present = LOCKFILE_MANAGERS.filter(([file]) =>
    existsSync(join(root, file)),
  ).map(([, manager]) => manager)
  const declared = declaredManager(root)
  const manager = present.find((name) => name === declared) ?? present[0]
  if (manager !== 'yarn') return manager ?? 'pnpm'
  // Only the lockfile of Yarn 2 and later opens with a metadata entry.
  return /^__metadata:/m.test(readFileSync(join(root, 'yarn.lock'), 'utf8'))
    ? 'yarn-berry'
    : 'yarn'
}
