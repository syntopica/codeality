import { access, readFile } from 'node:fs/promises'
import { dirname, relative, resolve, sep } from 'node:path'

import { parse } from 'smol-toml'

import { matchesWorkspacePattern } from '../scaffold/matchesWorkspacePattern.mjs'
import { repositoryRoot } from './repositoryRoot.mjs'

/**
 * Where uv keeps the lock of a project: at the root of the uv workspace that
 * has it as a member, looked for up to the repository root, otherwise beside
 * its own pyproject.toml. The file itself may not exist.
 */
export async function findUvLock(root) {
  const own = resolve(root, 'uv.lock')
  const top = await repositoryRoot(root)
  let directory = root
  while (directory !== top && dirname(directory) !== directory) {
    directory = dirname(directory)
    const workspace = await readWorkspace(directory)
    if (!workspace) continue
    const path = relative(directory, root).split(sep).join('/')
    const selects = (patterns) =>
      Array.isArray(patterns) &&
      patterns.some((pattern) =>
        matchesWorkspacePattern(
          pattern.replace(/^(?:\.\/)+/, '').replace(/\/+$/, ''),
          path,
        ),
      )
    // The nearest workspace decides, whether or not it takes the project.
    if (!selects(workspace.members) || selects(workspace.exclude)) return own
    const shared = resolve(directory, 'uv.lock')
    return await access(shared).then(
      () => shared,
      () => own,
    )
  }
  return own
}

async function readWorkspace(directory) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- a manifest above the project, inside its repository
    const text = await readFile(resolve(directory, 'pyproject.toml'), 'utf8')
    return parse(text).tool?.uv?.workspace
  } catch {
    return undefined
  }
}
