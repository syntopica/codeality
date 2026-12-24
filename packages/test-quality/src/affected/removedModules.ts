import { basename } from 'node:path'

import type { ChangedFile } from '@/model/ChangedFile.js'
import { MODULE_EXTENSION } from '@/model/MODULE_EXTENSION.js'
import { TEST_FILE } from '@/model/TEST_FILE.js'

/** The deleted files other modules may import; nothing imports a test file. */
export const removedModules = (changed: ChangedFile[]): string[] =>
  changed
    .filter(({ path, deleted }) => {
      const name = basename(path)
      return deleted && MODULE_EXTENSION.test(name) && !TEST_FILE.test(name)
    })
    .map(({ path }) => path)
