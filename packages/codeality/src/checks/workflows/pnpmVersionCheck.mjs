import { parseWorkflow } from '../../ci/parseWorkflow.mjs'
import { readProjectFile } from '../../config/readProjectFile.mjs'
import { readWorkflows } from '../../conformance/readWorkflows.mjs'

/**
 * pnpm/action-setup stops with "Multiple versions of pnpm specified" when its
 * `version` input and `packageManager` are not the same string, so `10` and
 * `pnpm@10.0.0` conflict too. A tag that moved to a release with this rule
 * broke jobs that had passed for months.
 */
export const pnpmVersionCheck = {
  id: 'workflow:pnpm-version',
  ecosystem: 'repo',
  scope: 'repository',
  description:
    'No pnpm/action-setup step sets a version other than the packageManager of package.json.',
  applies: () => true,
  async inspect(ctx) {
    const findings = []
    for (const workflow of await readWorkflows(ctx.repo.root)) {
      if (!workflow.text.includes('pnpm/action-setup@')) continue
      const { jobs, lineOf } = parseWorkflow(workflow)
      for (const [job, { steps }] of Object.entries(jobs)) {
        for (const [index, step] of (steps ?? []).entries()) {
          if (!step.uses?.startsWith('pnpm/action-setup@')) continue
          const version = String(step.with?.version ?? '')
          if (!version || version.includes('${{')) continue
          const file = step.with.package_json_file ?? 'package.json'
          const manifest = await readProjectFile(ctx.repo.root, file)
          const declared = /^pnpm@([^+]+)/.exec(
            manifest ? (JSON.parse(manifest).packageManager ?? '') : '',
          )?.[1]
          if (!declared || declared === version) continue
          findings.push({
            id: 'workflow:pnpm-version',
            subject: `${workflow.name}:${job}`,
            level: 'error',
            actual: `version ${version}, and ${file} declares pnpm@${declared}`,
            expected: 'one version, from packageManager',
            evidence: [
              {
                path: `.github/workflows/${workflow.name}`,
                line: lineOf(['jobs', job, 'steps', index, 'with', 'version']),
              },
            ],
            detail:
              'Remove `version` from the step: the action reads packageManager.',
          })
        }
      }
    }
    return findings
  },
}
