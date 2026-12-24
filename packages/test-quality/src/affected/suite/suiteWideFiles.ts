import { relative } from 'node:path'

import { isInside } from '@/affected/isInside.js'
import { configsFor } from '@/affected/suite/configsFor.js'
import { configuredFiles } from '@/affected/suite/configuredFiles.js'
import { reachedFiles } from '@/affected/suite/reachedFiles.js'
import { tracesSuiteFiles } from '@/affected/suite/tracesSuiteFiles.js'
import type { FileReader } from '@/model/FileReader.js'
import { TEST_FILE } from '@/model/TEST_FILE.js'

/**
 * The changed files every test may depend on that the installed Vitest does not
 * link to any: a global setup, what it, a setup file or the configuration
 * imports, and `__mocks__` files under the root. Empty from Vitest 5.1, which
 * traces them. A setup file itself is left to Vitest, which reruns its project.
 */
export const suiteWideFiles = (
  changed: string[],
  io: FileReader,
  root: string,
): Set<string> => {
  const candidates = changed.filter((path) => !TEST_FILE.test(path))
  if (candidates.length === 0 || tracesSuiteFiles(io, root)) return new Set()
  const own = reachedFiles(io, configsFor(candidates, io, root))
  const configs = reachedFiles(io, [
    ...own,
    ...configuredFiles(io, own, 'extends', root),
  ])
  const setup = configuredFiles(io, configs, 'setupFiles', root)
  const global = configuredFiles(io, configs, 'globalSetup', root)
  const reached = new Set([
    ...configs,
    ...reachedFiles(io, global),
    ...[...reachedFiles(io, setup)].filter((path) => !setup.includes(path)),
  ])
  return new Set(
    candidates.filter(
      (path) =>
        reached.has(path) ||
        (isInside(root, path) &&
          relative(root, path).split(/[\\/]/u).includes('__mocks__')),
    ),
  )
}
