import { join } from 'node:path'

import { ancestorDirectories } from '@/affected/suite/ancestorDirectories.js'
import { manifestAt } from '@/affected/suite/manifestAt.js'
import type { FileReader } from '@/model/FileReader.js'
import { FIRST_TRACING_VITEST } from '@/model/FIRST_TRACING_VITEST.js'

/**
 * Whether the Vitest installed for `root` links setup, configuration and mock
 * files to the tests itself. True when none is installed: nothing can run.
 */
export const tracesSuiteFiles = (io: FileReader, root: string): boolean => {
  for (const directory of ancestorDirectories(root)) {
    const manifest = manifestAt(io, join(directory, 'node_modules', 'vitest'))
    if (manifest === undefined) continue
    const [major = 0, minor = 0] = String(manifest['version'])
      .split('.')
      .map(Number)
    const [firstMajor, firstMinor] = FIRST_TRACING_VITEST
    return major > firstMajor || (major === firstMajor && minor >= firstMinor)
  }
  return true
}
