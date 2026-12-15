import { resolve } from 'node:path'

import { loadExceptions } from '../conformance/loadExceptions.mjs'

/**
 * The waivers that apply inside one repository, and the findings about the
 * exception files themselves (invalid JSON, missing reason, expired). The
 * repository root's file applies everywhere; a project's own file - which is
 * where `create-baseline --check` has always read it - applies to that
 * project only, unless an entry names its project itself.
 */
export async function loadWaivers(repoRoot, projectPaths, today) {
  const waivers = []
  const findings = []
  for (const path of ['.', ...projectPaths.filter((p) => p !== '.')]) {
    const result = await loadExceptions(resolve(repoRoot, path), today)
    for (const waiver of result.waivers) {
      waivers.push(
        path === '.' || waiver.project != null
          ? waiver
          : { ...waiver, project: path },
      )
    }
    for (const finding of result.findings) findings.push({ path, finding })
  }
  return { waivers, findings }
}
