import { exitCodeFor } from '../doctor/exitCodeFor.mjs'
import { applyPlan } from '../install/applyPlan.mjs'
import { planRepository } from '../install/planRepository.mjs'
import { readJournal } from '../install/readJournal.mjs'
import { renderPlan } from '../install/renderPlan.mjs'
import { renderPlanJsonLines } from '../install/renderPlanJsonLines.mjs'
import { runCommand } from '../install/runCommand.mjs'
import { todayIso } from '../legacy/todayIso.mjs'
import { createVersionLookup } from '../versions/createVersionLookup.mjs'
import { parseInstallArgs } from './parseInstallArgs.mjs'
import { readCatalogs } from './readCatalogs.mjs'
import { resolveRepositories } from './resolveRepositories.mjs'
import { unknownOnly } from './unknownOnly.mjs'

/**
 * `codeality install`: plans what would close each repository's open
 * `doctor` findings and prints it; with `--write` applies the plan (files
 * through a journal, packages through the project's manager) and plans
 * again to show what is left. A dry run writes nothing; the
 * only commands it runs are the `init --check` of other ecosystems' tools.
 * Returns the exit code: 0 nothing left to do, 1 operations planned,
 * conflicts or failing findings left, 2 invalid invocation, 3 a repository
 * could not be planned or applied. One failing repository does not stop the
 * others.
 */
export async function runInstall(argv, io = {}) {
  const out = io.stdout ?? process.stdout
  const err = io.stderr ?? process.stderr
  const cwd = io.cwd ?? process.cwd()
  const home = io.home ?? process.env.HOME ?? cwd
  const parsed = parseInstallArgs(argv)
  if (parsed.error) {
    err.write(`codeality install: ${parsed.error}\n`)
    return 2
  }
  const options = parsed.options
  const unknown = unknownOnly(options.only)
  if (unknown) {
    err.write(`codeality install: ${unknown}\n`)
    return 2
  }
  const resolved = await resolveRepositories({
    cwd,
    home,
    workspace: options.workspace,
    root: options.root,
    paths: options.paths.length ? options.paths : ['.'],
  })
  if (resolved.error) {
    err.write(`codeality install: ${resolved.error}\n`)
    return 2
  }
  const catalogs = await readCatalogs()
  const settings = {
    catalogs,
    today: todayIso(),
    only: options.only,
    run: io.run ?? runCommand,
    profile: options.profile,
    lookup: createVersionLookup({
      offline: options.offline,
      catalogs,
      fetch: io.fetch,
    }),
  }
  const render = options.json ? renderPlanJsonLines : renderPlan
  const codeFor = ({ result, plan }) =>
    plan.files.length || plan.commands.length || plan.conflicts.length
      ? 1
      : exitCodeFor(
          [
            ...result.findings,
            ...result.projects.flatMap((project) => project.findings),
          ],
          { strict: false },
        )

  let exit = 0
  for (const repo of resolved.repos) {
    let code
    try {
      let planned = await planRepository(repo, settings)
      out.write(render(repo.name, planned.plan))
      code = codeFor(planned)
      const { files, commands } = planned.plan
      const leftover = options.write ? null : await readJournal(repo.root)
      if (leftover) {
        err.write(
          `codeality install: ${repo.name}: an earlier --write stopped part-way. The next one restores the files listed in ${leftover.path}, or refuses if they were edited since\n`,
        )
      }
      if (options.write && files.length + commands.length) {
        const outcome = await applyPlan(repo.root, planned.plan, {
          allowDirty: options.allowDirty,
          run: io.run ?? runCommand,
        })
        if (outcome.status === 'applied') {
          planned = await planRepository(repo, settings)
          if (!options.json) out.write('after install:\n')
          out.write(render(repo.name, planned.plan))
          code = codeFor(planned)
        } else {
          err.write(
            `codeality install: ${repo.name}: ${outcome.status}: ${outcome.reason}\n`,
          )
          code = 3
        }
      }
    } catch (error) {
      err.write(`codeality install: ${repo.name}: ${error.message}\n`)
      code = 3
    }
    exit = Math.max(exit, code)
  }
  return exit
}
