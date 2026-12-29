import { access, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { findOtherHookManager } from '../hooks/findOtherHookManager.mjs'
import { baselineScripts } from './baselineScripts.mjs'
import { detectFramework } from './detectFramework.mjs'
import { graphSources } from './graphSources.mjs'
import { hasTaduBacklog } from './hasTaduBacklog.mjs'
import { wiringFiles } from './wiringFiles.mjs'
import { writeCiWorkflow } from './writeCiWorkflow.mjs'
import { writeNewScript } from './writeNewScript.mjs'

// Writes the quality-gate wiring a project is missing and returns what it did.
//
// Never overwrites: a file that exists is the project's, however it got there,
// and a tuned knip config is exactly the thing an adopter spent time on. Same
// for scripts - only names the project does not define are added.
//
// `alternatives` is every other filename the tool itself would load, not a
// guess. Miss one and the write is worse than useless: consumer-m
// carried a `knip.json` that set `project` to `["tsconfig.json"]`, so knip
// scanned almost nothing and called 34 live dependencies unused. This tool
// wrote `knip.config.ts` next to it, knip went on loading the json, and the
// gate stayed broken while looking configured. A shadowed file is reported by
// name rather than skipped in silence.
//
// `otherHooks` says in words why a repository with git hooks of its own got
// no lefthook.yml and no `prepare` script, or is null.
export async function writeMissing(root, deps) {
  const written = []
  const shadowed = []
  const framework = detectFramework(deps)
  const tadu = await hasTaduBacklog(root)

  const manifestPath = resolve(root, 'package.json')
  // Fixed filename under the directory the caller chose to run in, which is
  // the whole point of this tool - not untrusted input.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  const otherHooks = await findOtherHookManager(root, manifest)

  const files = wiringFiles({ root, framework, tadu }).filter(
    ([name]) => !(otherHooks && name === 'lefthook.yml'),
  )

  for (const [name, render, alternatives, runs = []] of files) {
    let found
    for (const candidate of [name, ...alternatives]) {
      try {
        await access(resolve(root, candidate))
        found = candidate
        break
      } catch {
        /* not there */
      }
    }
    if (found) {
      if (found !== name) shadowed.push([found, name])
      continue
    }
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    await writeFile(resolve(root, name), render(), 'utf8')
    written.push(name)
    for (const [path, content] of runs) {
      if (await writeNewScript(resolve(root, path), content()))
        written.push(path)
    }
  }

  manifest.scripts ??= {}
  const added = []
  const sources = await graphSources(root, framework)
  for (const [name, command] of Object.entries(baselineScripts({ sources }))) {
    if (manifest.scripts[name] || (otherHooks && name === 'prepare')) continue
    manifest.scripts[name] = command
    added.push(name)
  }
  if (added.length) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  }

  // Last, and after the scripts: the workflow it writes calls `check:ci`,
  // `check:quality` and `check:security`, so writing it before those exist
  // would produce a pipeline whose first run fails on a missing script.
  const workflow = await writeCiWorkflow(root, {
    hasBuild: Boolean(manifest.scripts.build),
  })
  if (workflow.written) written.push(workflow.written)

  return { framework, written, shadowed, scripts: added, workflow, otherHooks }
}
