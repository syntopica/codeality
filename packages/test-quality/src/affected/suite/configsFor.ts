import { dirname, join } from 'node:path'

import { isInside } from '@/affected/isInside.js'
import { ancestorDirectories } from '@/affected/suite/ancestorDirectories.js'
import { textOf } from '@/affected/suite/textOf.js'
import type { FileReader } from '@/model/FileReader.js'
import { VITEST_CONFIG_NAMES } from '@/model/VITEST_CONFIG_NAMES.js'

/** The Vitest configurations of the root and of the packages in it that hold the changed files. */
export const configsFor = (
  changed: string[],
  io: FileReader,
  root: string,
): string[] => {
  const above = changed
    .flatMap((path) => ancestorDirectories(dirname(path)))
    .filter((directory) => isInside(root, directory))
  return [...new Set([root, ...above])]
    .flatMap((directory) =>
      VITEST_CONFIG_NAMES.map((name) => join(directory, name)),
    )
    .filter((path) => textOf(io, path) !== undefined)
}
