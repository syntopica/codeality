import { doctorRepository } from '../doctor/doctorRepository.mjs'
import { exitCodeFor } from '../doctor/exitCodeFor.mjs'
import { checksFor } from '../doctor/registry.mjs'
import { renderEstateTable } from '../doctor/renderEstateTable.mjs'
import { renderHuman } from '../doctor/renderHuman.mjs'
import { renderJsonLines } from '../doctor/renderJsonLines.mjs'
import { todayIso } from '../legacy/todayIso.mjs'
import { createVersionLookup } from '../versions/createVersionLookup.mjs'
import { parseDoctorArgs } from './parseDoctorArgs.mjs'
import { readCatalogs } from './readCatalogs.mjs'
import { resolveRepositories } from './resolveRepositories.mjs'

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
  const catalogs = await readCatalogs()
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
  const resolved = await resolveRepositories({
    cwd,
    home,
    workspace: options.workspace,
    root: options.root,
    paths: [options.path ?? '.'],
  })
  if (resolved.error) {
    err.write(`codeality doctor: ${resolved.error}\n`)
    return 2
  }
  const { repos, ignored } = resolved

  const results = []
  const unsupported = []
  let incomplete = false
  for (const repo of repos) {
    try {
      const result = await doctorRepository(repo, {
        catalogs,
        today,
        only: options.only,
        focus: repo.focus,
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
