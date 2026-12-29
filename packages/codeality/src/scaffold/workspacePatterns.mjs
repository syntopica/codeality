import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { parse } from 'yaml'

import { stripBom } from '../config/stripBom.mjs'
/**
 * The workspace patterns a repository declares, as written: `workspaces` of
 * package.json, or `packages` of pnpm-workspace.yaml. A file that is missing
 * or does not parse declares none.
 */
export async function workspacePatterns(root) {
  const read = async (name, parser) => {
    try {
      // A path under the project this CLI was invoked against.
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      return parser(stripBom(await readFile(resolve(root, name), 'utf8')))
    } catch {
      return null
    }
  }
  const declared = (await read('package.json', JSON.parse))?.workspaces
  const patterns =
    [declared, declared?.packages].find(Array.isArray) ??
    (await read('pnpm-workspace.yaml', parse))?.packages
  return Array.isArray(patterns)
    ? patterns.filter((pattern) => typeof pattern === 'string')
    : []
}
