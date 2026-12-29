import { access } from 'node:fs/promises'
import { resolve } from 'node:path'

import { wiringFiles } from '../scaffold/wiringFiles.mjs'
import { inProject } from './inProject.mjs'
import { REPOSITORY_FILES } from './repositoryFiles.mjs'

/**
 * A `create` for each gate wiring file (knip, lefthook, oxlint, Renovate,
 * dependency-cruiser) the project has under no name at all. A row whose file
 * or one of its alternatives exists yields nothing: the project's own
 * config is never replaced, and never shadowed by a second one. A nested
 * project gets none of the files read at the repository root only.
 */
export async function planWiringFiles(
  { root, project, framework, tadu },
  base,
) {
  const operations = []
  const directory = resolve(root, project)
  for (const [name, render, alternatives, runs = []] of wiringFiles({
    root: directory,
    framework,
    tadu,
  })) {
    if (project !== '.' && REPOSITORY_FILES.has(name)) continue
    let present = false
    for (const candidate of [name, ...alternatives]) {
      try {
        await access(resolve(directory, candidate))
        present = true
        break
      } catch {
        /* not there */
      }
    }
    if (present) continue
    for (const [path, content] of [[name, render], ...runs]) {
      operations.push({
        ...base,
        kind: 'file',
        path: inProject(project, path),
        edit: { type: 'create', content: content() },
      })
    }
  }
  return operations
}
