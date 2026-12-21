import { projectSteps } from '../../ci/projectSteps.mjs'
import { recursivePnpmSteps } from '../../ci/recursivePnpmSteps.mjs'
import { secretScanSteps } from '../../ci/secretScanSteps.mjs'
import { ciEntrypoints } from '../../conformance/ciEntrypoints.mjs'
import { expandScripts } from '../../conformance/expandScripts.mjs'
import { GATES } from '../../conformance/gates.mjs'
import { matchWaiver } from '../../doctor/matchWaiver.mjs'
import { readHookCommand } from '../../hooks/readHookCommand.mjs'
import { readLefthookCommands } from '../../hooks/readLefthookCommands.mjs'

/**
 * Every baseline gate is reached by a CI step that runs automatically and
 * can fail the run - directly (`gitleaks detect` inline) or through the
 * package scripts it invokes. A gate reached only from a manual workflow is
 * `manual only`, only from a step that cannot fail is `not enforcing`, and
 * otherwise `never invoked` - or `unknown` when only a recursive or filtered
 * pnpm step in a directory above the project names it, since whether pnpm
 * counts the project as a workspace member is not read. Replaces the legacy gate coverage in `doctor`
 * and keeps its `gate:<id>` finding ids, so existing waivers still match.
 *
 * When the owner waived ci:trigger (CI is manual on purpose and the gates
 * run locally from the pre-push hook), a manual step counts and each
 * lefthook pre-push command, with the shell script it names, is an
 * entrypoint, so only a gate nothing runs is reported.
 */
export const ciGatesCheck = {
  id: 'ci:gates',
  ecosystem: 'npm',
  scope: 'project',
  requires: ['ci:trigger'],
  description:
    'Each gate (type-check, lint, format, test, dupes, knip, deps:graph, type-coverage, secrets, audit, and test-audit with @syntopica/test-quality) is reached by an automatic, enforcing CI step.',
  applies: (ctx) => ctx.project.adopted,
  async inspect(ctx) {
    if (ctx.npmError) throw ctx.npmError
    if (ctx.ciError) throw ctx.ciError
    const { scripts, runners, deps } = ctx.npm
    const steps = projectSteps(ctx)
    const recursiveSteps = recursivePnpmSteps(ctx)
    const manualAccepted =
      !ctx.ci.workflows.some((workflow) => workflow.automatic) &&
      matchWaiver(
        { id: 'ci:trigger', project: ctx.project.path, subject: null },
        ctx.waivers ?? [],
      ) !== null
    if (manualAccepted) {
      const hooks = await readLefthookCommands(ctx.repo.root)
      for (const run of hooks?.['pre-push'] ?? []) {
        const command = await readHookCommand(ctx.repo.root, run)
        const entries = ciEntrypoints(
          [{ name: 'pre-push', text: command }],
          scripts,
        )
        const { names, text } = expandScripts(scripts, entries, runners)
        steps.push({
          command: { automatic: true, enforcing: true },
          names,
          text: `${command}\n${text}`,
        })
      }
    }
    const rank = { ok: 0, 'not enforcing': 1, 'manual only': 2 }
    const findings = []
    for (const gate of GATES) {
      if (gate.when && !gate.when(deps)) continue
      let best = null
      // A secret scan above the project reads the project too.
      const candidates =
        gate.id === 'secrets' ? [...steps, ...secretScanSteps(ctx)] : steps
      for (const step of candidates) {
        if (!step.names.has(gate.script) && !gate.tool.test(step.text)) continue
        const { enforcing } = step.command
        const automatic = step.command.automatic || manualAccepted
        const state =
          automatic && enforcing
            ? 'ok'
            : automatic
              ? 'not enforcing'
              : 'manual only'
        if (!best || rank[state] < rank[best.state]) best = { state, step }
      }
      if (best?.state === 'ok') continue
      const recursive = best
        ? null
        : recursiveSteps.find(
            (step) => step.names.has(gate.script) || gate.tool.test(step.text),
          )
      if (recursive) {
        const { workingDirectory, workflow, line, text } = recursive.command
        const dir = (workingDirectory ?? '.').replace(/^\.\/?|\/$/g, '')
        findings.push({
          id: `gate:${gate.id}`,
          subject: gate.id,
          level: 'warn',
          status: 'unknown',
          actual: `only a recursive pnpm step at ${dir ? dir : 'the repository root'} names it (${text}); workspace membership is not verified statically`,
          expected: 'reached by an automatic CI step that can fail the run',
          evidence: [{ path: `.github/workflows/${workflow}`, line }],
        })
        continue
      }
      findings.push({
        id: `gate:${gate.id}`,
        subject: gate.id,
        level: 'error',
        actual: best?.state ?? 'never invoked',
        expected: 'reached by an automatic CI step that can fail the run',
        evidence: best
          ? [
              {
                path: `.github/workflows/${best.step.command.workflow}`,
                line: best.step.command.line,
              },
            ]
          : [],
        detail: scripts[gate.script]
          ? `Run \`pnpm ${gate.script}\` from the workflow that runs on push and pull_request.`
          : `Add a \`${gate.script}\` script and run it from the workflow that runs on push and pull_request.`,
      })
    }
    return findings
  },
}
