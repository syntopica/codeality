import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'

import { inProject } from './inProject.mjs'
import { readTemplateFile } from './readTemplateFile.mjs'

/**
 * The `server/tsconfig.json` of a template that has one (Nuxt), for a project
 * with a `server/` folder and none. Without it the ESLint project service
 * takes the root tsconfig, which leaves the server files out.
 */
export async function planServerTsConfig(template, directory, base) {
  const content = await readTemplateFile(template, 'server/tsconfig.json')
  if (content === null) return []
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- the server folder of the project
  const found = await readdir(resolve(directory, 'server')).catch(() => null)
  if (found === null || found.includes('tsconfig.json')) return []
  return [
    {
      ...base,
      kind: 'file',
      path: inProject(base.project, 'server/tsconfig.json'),
      edit: { type: 'create', content },
    },
  ]
}
