import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'

import { GRAPH_FOLDERS } from './graphFolders.mjs'

/**
 * The folders `deps:graph` cruises: the ones of the framework that the project
 * has, or `.` when it has none, since dependency-cruiser fails on a folder that
 * does not exist.
 */
export async function graphSources(directory, framework) {
  const present = []
  for (const folder of GRAPH_FOLDERS[framework] ?? GRAPH_FOLDERS.default) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a fixed folder name of the project
    const found = await stat(resolve(directory, folder)).catch(() => null)
    if (found?.isDirectory()) present.push(folder)
  }
  return present.length ? present : ['.']
}
