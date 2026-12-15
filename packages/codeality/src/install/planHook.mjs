import { readLefthookCommands } from '../hooks/readLefthookCommands.mjs'

/**
 * A hook that is wired but not installed in this clone is installed through
 * lefthook, the manager the baseline ships. A hook that does not run the
 * tool, and any hook of a repository without lefthook (a custom dispatcher,
 * another manager), is left alone and stays reported.
 */
export async function planHook(ctx, finding) {
  if (finding.severity !== 'warn') return null
  if (!(await readLefthookCommands(ctx.repo.root))) return null
  return [
    {
      kind: 'command',
      check: finding.id,
      subject: finding.subject,
      project: '.',
      action: 'hooks',
    },
  ]
}
