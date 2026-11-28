import { splitActionRequired } from './splitActionRequired.mjs'

// `changes` is [{ name, from, to, sections, link }]. What a person must do
// comes first and on its own; the other notes follow, newest release first.
export function formatChanges(changes) {
  const actions = []
  const notes = []
  for (const { name, from, to, sections, link } of changes) {
    notes.push(`${name} ${from} -> ${to}`)
    if (sections.length === 0) {
      notes.push(`  no changelog entries shipped, see ${link}`)
    }
    for (const { version, body } of sections) {
      const { action, rest } = splitActionRequired(body)
      if (action) actions.push(`${name} ${version}\n${action}`)
      if (rest) notes.push(`  ${version}\n${rest.replace(/^(?=.)/gm, '    ')}`)
    }
  }
  const lines = []
  if (actions.length > 0) {
    lines.push('ACTION REQUIRED', '', actions.join('\n\n'), '')
  }
  lines.push('Changes', '', notes.join('\n'))
  return lines.join('\n')
}
