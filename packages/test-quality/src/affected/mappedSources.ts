import { matchesGlob, relative, resolve } from 'node:path'

import type { AffectedConfig } from '@/model/AffectedConfig.js'

/** The `to` files of every map entry a changed file matches, as absolute paths. */
export const mappedSources = (
  changed: string[],
  config: AffectedConfig,
  root: string,
): string[] =>
  config.map
    .filter((entry) =>
      changed.some((path) => matchesGlob(relative(root, path), entry.when)),
    )
    .flatMap((entry) => entry.to.map((target) => resolve(root, target)))
