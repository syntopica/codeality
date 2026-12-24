import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { readWorkflows } from '../conformance/readWorkflows.mjs'
import { findUvLock } from './findUvLock.mjs'
import { repositoryRoot } from './repositoryRoot.mjs'

/**
 * Everything the Python conformance checks read, gathered once.
 *
 * Workflows are read from the enclosing repository, since a nested project's
 * workflow lives at that root, and the lock of a uv workspace member from the
 * workspace root. `pyproject` and `lock` are raw text: the checks look for one
 * dependency name and one pinned version.
 */
export async function loadPythonContext(root, versions) {
  return {
    root,
    versions,
    pyproject: await readText(resolve(root, 'pyproject.toml')),
    lock: await readText(await findUvLock(root)),
    workflows: await readWorkflows(await repositoryRoot(root)),
  }
}

async function readText(path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    return await readFile(path, 'utf8')
  } catch {
    return ''
  }
}
