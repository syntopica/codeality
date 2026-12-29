import { dirname, relative, resolve, sep } from 'node:path'

import { parse } from 'yaml'

import { readProjectFile } from '../config/readProjectFile.mjs'
import { repositoryRoot } from '../python/repositoryRoot.mjs'

/**
 * The catalogs a `catalog:` specifier of the project refers to: those of the
 * nearest `pnpm-workspace.yaml` up to the repository root. `path` is that file
 * relative to the project, `catalogs` maps a catalog name (`default` for
 * `catalog:`) to its entries. Null without the file.
 */
export async function readCatalogs(root) {
  const top = await repositoryRoot(root)
  for (let dir = resolve(root); ; dir = dirname(dir)) {
    const text = await readProjectFile(dir, 'pnpm-workspace.yaml')
    if (text !== null) {
      const config = parse(text) ?? {}
      const path = relative(root, resolve(dir, 'pnpm-workspace.yaml'))
      return {
        path: path.split(sep).join('/'),
        catalogs: { default: config.catalog, ...config.catalogs },
      }
    }
    if (dir === resolve(top) || dir === dirname(dir)) return null
  }
}
