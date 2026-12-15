/**
 * A plan as one JSON object per line, in the plan's own order: every file
 * operation, command, conflict and manual item, each with the same keys so a
 * consumer can read any line the same way.
 */
export function renderPlanJsonLines(repoName, plan) {
  const line = (kind, fields) =>
    JSON.stringify({
      schemaVersion: 1,
      repo: repoName,
      project: fields.project ?? null,
      kind,
      check: fields.check ?? null,
      subject: fields.subject ?? null,
      path: fields.path ?? null,
      expect: fields.expect ?? null,
      post: fields.post ?? null,
      argv: fields.argv ?? null,
      reason: fields.reason ?? null,
      proposed: fields.proposed ?? null,
      text: fields.text ?? null,
    })
  const lines = [
    ...plan.files.flatMap((file) =>
      file.operations.map((operation) =>
        line('file', { ...operation, expect: file.expect, post: file.post }),
      ),
    ),
    ...plan.commands.map((command) => line('command', command)),
    ...plan.conflicts.map((conflict) => line('conflict', conflict)),
    ...plan.manual.map((item) => line('manual', item)),
  ]
  return lines.length ? `${lines.join('\n')}\n` : ''
}
