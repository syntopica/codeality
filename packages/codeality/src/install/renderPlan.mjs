/**
 * A plan as text for a person: what would be created, edited and run, then
 * what install will not decide (conflicts, with the proposed value) and what
 * has no automatic fix. `nothing to do` when all four are empty.
 */
export function renderPlan(repoName, plan) {
  const lines = []
  const tag = (operation) =>
    `[${operation.check}${operation.subject ? ` ${operation.subject}` : ''}]`
  for (const file of plan.files) {
    for (const operation of file.operations) {
      const { edit } = operation
      const what =
        edit.type === 'create'
          ? `create   ${file.path}`
          : edit.type === 'json-set'
            ? `edit     ${file.path}: ${edit.pointer.join('.')} = ${JSON.stringify(edit.value)}`
            : `edit     ${file.path}: ${
                edit.type === 'merge'
                  ? edit.detail
                  : edit.type === 'replace'
                    ? `${edit.pairs[0][0]} to ${edit.pairs[0][1]}`
                    : edit.type === 'pin-action'
                      ? `${edit.from} to ${edit.commit} (${edit.version})`
                      : `insert ${edit.content.trim().split('\n')[0]}`
              }`
      lines.push(`  ${what}  ${tag(operation)}`)
    }
  }
  for (const command of plan.commands) {
    lines.push(`  run      ${command.argv.join(' ')}  (in ${command.project})`)
  }
  for (const conflict of plan.conflicts) {
    lines.push(
      `  conflict ${conflict.path}: ${conflict.reason}${
        conflict.proposed ? `; proposed ${conflict.proposed}` : ''
      }  ${tag(conflict)}`,
    )
  }
  for (const item of plan.manual) {
    lines.push(
      `  manual   ${item.project}: ${item.text ?? 'no automatic fix'}  ${tag(item)}`,
    )
  }
  return `${repoName}\n${lines.length ? lines.join('\n') : '  nothing to do'}\n`
}
