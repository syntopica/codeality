import { mkdir, mkdtemp, realpath, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

import { loadContext } from '../../src/conformance/loadContext.mjs'

// Test fixture: `files` (path -> text) in a temporary repository, and the
// context a check reads for the project at `project` inside it.
export async function projectCtx(files, { project = '.', today } = {}) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'cq-config-')))
  for (const [name, text] of Object.entries(files)) {
    await mkdir(dirname(join(root, name)), { recursive: true })
    await writeFile(join(root, name), text)
  }
  const abs = resolve(root, project)
  return {
    repo: { root, name: 'fixture' },
    project: { path: project, adopted: true, abs },
    adopted: true,
    today: today ?? '2026-12-16',
    npm: files[join(project, 'package.json')]
      ? await loadContext(abs, {})
      : undefined,
  }
}
