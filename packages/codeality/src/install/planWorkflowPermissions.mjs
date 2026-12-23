import { needsOnlyReadToken } from '../ci/needsOnlyReadToken.mjs'
import { parseWorkflow } from '../ci/parseWorkflow.mjs'
import { readProjectFile } from '../config/readProjectFile.mjs'

/**
 * Gives a workflow a read-only token, when nothing in it shows a job that
 * needs more. Any other workflow stays with a person.
 */
export async function planWorkflowPermissions(ctx, finding) {
  const { path } = finding.evidence[0]
  const text = await readProjectFile(ctx.repo.root, path)
  const workflow = { name: path, text }
  if (
    text.includes('\r') ||
    parseWorkflow(workflow).permissions !== null ||
    !needsOnlyReadToken(workflow)
  ) {
    return null
  }
  return [
    {
      kind: 'file',
      check: finding.id,
      subject: finding.subject,
      project: '.',
      path,
      edit: {
        type: 'insert-after',
        pattern: String.raw`(?:^|\n)(?=jobs:)`,
        content: 'permissions:\n  contents: read\n\n',
      },
    },
  ]
}
