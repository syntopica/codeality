import { parseWorkflow } from './parseWorkflow.mjs'

// Actions that work with `contents: read`: they check out, install a tool or
// use the run's own cache and artifacts.
const READ_ONLY =
  /^(?:actions\/(?:checkout|setup-[a-z]+|cache|upload-artifact|download-artifact)|pnpm\/action-setup|astral-sh\/setup-uv|oven-sh\/setup-bun|subosito\/flutter-action|dart-lang\/setup-dart|dtolnay\/rust-toolchain|Swatinem\/rust-cache|raven-actions\/actionlint)(?:\/[a-z]+)?@/
const TOKEN = /GITHUB_TOKEN|github\.token|GH_TOKEN|\bgh\s|git push/

/**
 * Whether every job that inherits the workflow's permissions works with
 * `contents: read`: it runs known read-only actions and names no GitHub token.
 * shortcut: a script that pushes or calls `gh` itself is not seen, read the
 * scripts a step runs if that ever breaks a workflow.
 */
export function needsOnlyReadToken(workflow) {
  const { jobs, env } = parseWorkflow(workflow)
  const inheriting = Object.values(jobs).filter((job) => !job.permissions)
  return (
    !TOKEN.test(JSON.stringify([env, inheriting])) &&
    inheriting.every(
      (job) =>
        !job.uses &&
        (job.steps ?? []).every(
          (step) => !step.uses || READ_ONLY.test(step.uses),
        ),
    )
  )
}
