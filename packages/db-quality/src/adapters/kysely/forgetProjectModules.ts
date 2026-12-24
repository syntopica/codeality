import { sep } from 'node:path'

import type { JitiLoader } from '@/adapters/kysely/JitiLoader.js'

/** Drops from jiti's cache the project's own modules loaded since `loaded`, so the next import runs them again. */
export const forgetProjectModules = (
  jiti: JitiLoader,
  loaded: ReadonlySet<string>,
): void => {
  for (const path of Object.keys(jiti.cache))
    if (!loaded.has(path) && !path.includes(`${sep}node_modules${sep}`))
      Reflect.deleteProperty(jiti.cache, path)
}
