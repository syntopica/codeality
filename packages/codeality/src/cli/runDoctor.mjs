import { realpath } from 'node:fs/promises'
import { basename, resolve } from 'node:path'

import { readCatalog } from '../catalog/readCatalog.mjs'
import { discoverRepositories } from '../discovery/discoverRepositories.mjs'
import { findGitRoot } from '../discovery/findGitRoot.mjs'
import { readWorkspaceConfig } from '../discovery/readWorkspaceConfig.mjs'
import { doctorRepository } from '../doctor/doctorRepository.mjs'
import { exitCodeFor } from '../doctor/exitCodeFor.mjs'
import { checksFor } from '../doctor/registry.mjs'
import { renderEstateTable } from '../doctor/renderEstateTable.mjs'
import { renderHuman } from '../doctor/renderHuman.mjs'
import { renderJsonLines } from '../doctor/renderJsonLines.mjs'
import { todayIso } from '../legacy/todayIso.mjs'
import { createVersionLookup } from '../versions/createVersionLookup.mjs'
import { parseDoctorArgs } from './parseDoctorArgs.mjs'

/**
 * `codeality doctor`: checks one repository (the git root enclosing `path`,
 * narrowed to the projects at or under `path`) or, with `--workspace`, every
 * repository under a root. Read-only: it reads files and runs read-only git
 * commands, and never imports or executes project code. Returns the exit
 * code: 0 clean, 1 failing findings, 2 invalid invocation or configuration,
 * 3 the run could not complete.
 */
export async function runDoctor(argv, io = {}) {
  const out = io.stdout ?? process.stdout
  const err = io.stderr ?? process.stderr
  const cwd = io.cwd ?? process.cwd()
  const home = io.home ?? process.env.HOME ?? cwd
  const parsed = parseDoctorArgs(argv)
  if (parsed.error) {
    err.write(`codeality doctor: ${parsed.error}\n`)
    return 2
  }
  const options = parsed.options
  const catalogs = {}
  for (const name of [
    'npm',
    'npm-optional',
    'python',
    'dart',
    'go',
    'swift',
    'rust',
    'migrations',
  ]) {
    catalogs[name] = await readCatalog(name)
  }
  const today = todayIso()
  // One lookup for the whole run, so a workspace scan asks each registry
  // about each tool once.
  const lookup = createVersionLookup({
    offline: options.offline,
    catalogs,
    fetch: io.fetch,
  })

  const ecosystems = ['npm', 'python', 'dart', 'go', 'swift', 'rust', 'repo']
  if (
    options.only &&
    !ecosystems.includes(options.only) &&
    !ecosystems.some((ecosystem) =>
      checksFor(ecosystem).some((check) => check.id === options.only),
    )
  ) {
    err.write(
      `codeality doctor: --only ${options.only} names no check or ecosystem (see codeality explain <id>)\n`,
    )
    return 2
  }
  // git reports real paths; a root or target reached through a symlink
  // (macOS /var, a linked ~/p) has to be compared in the same form.
  const real = async (path) => {
    try {
      // eslint-disable-next-line security/detect-non-literal-fs-filename -- the path the person passed
      return await realpath(path)
    } catch {
      return path
    }
  }

  let repos
  let ignored = []
  let focus = null
  if (options.workspace) {
    const root = await real(resolve(cwd, options.root ?? resolve(home, 'p')))
    let config
    try {
      config = await readWorkspaceConfig(root)
    } catch (error) {
      err.write(`codeality doctor: ${error.message}\n`)
      return 2
    }
    ;({ repos, ignored } = await discoverRepositories(root, config))
    if (!repos.length && !ignored.length) {
      err.write(`codeality doctor: no git repository under ${root}\n`)
      return 2
    }
  } else {
    const target = await real(resolve(cwd, options.path ?? '.'))
    const found = await findGitRoot(target)
    if (!found) {
      err.write(`codeality doctor: ${target} is not inside a git repository\n`)
      return 2
    }
    repos = [{ name: basename(found.root), ...found }]
    focus = target
  }

  const results = []
  const unsupported = []
  let incomplete = false
  for (const repo of repos) {
    try {
      const result = await doctorRepository(repo, {
        catalogs,
        today,
        only: options.only,
        focus,
        lookup,
      })
      if (!result.projects.length) unsupported.push(repo.name)
      results.push(result)
    } catch (error) {
      incomplete = true
      err.write(`codeality doctor: ${repo.name}: ${error.message}\n`)
    }
  }

  const findings = results.flatMap((result) => [
    ...result.findings,
    ...result.projects.flatMap((project) => project.findings),
  ])
  const counted = findings.filter((finding) => finding.status !== 'waived')
  const summary =
    `${findings.length} findings: ` +
    `${counted.filter((f) => f.status === 'open' && f.severity === 'error').length} error, ` +
    `${counted.filter((f) => f.status === 'open' && f.severity === 'warn').length} warn, ` +
    `${counted.filter((f) => f.status === 'blocked').length} blocked, ` +
    `${counted.filter((f) => f.status === 'unknown').length} unknown, ` +
    `${findings.length - counted.length} waived\n`
  if (options.json) {
    out.write(renderJsonLines(findings))
    err.write(summary)
  } else {
    const text = renderHuman(findings)
    if (text) out.write(`${text}\n`)
    if (options.workspace) {
      out.write(renderEstateTable({ repos: results, unsupported, ignored }))
    } else {
      out.write(summary)
    }
  }
  return exitCodeFor(findings, { strict: options.strict, incomplete })
}
