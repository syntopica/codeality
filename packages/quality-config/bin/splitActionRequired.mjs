const ACTION_HEADING = /^#{3,4} action required\s*$/i
const ANY_HEADING = /^#{1,4} /

// Separates the `### Action required` subsection of one release from the rest
// of its notes, so the printer can show what a person must do before what
// merely changed.
export function splitActionRequired(body) {
  const action = []
  const rest = []
  let inAction = false
  for (const line of body.split('\n')) {
    if (ACTION_HEADING.test(line)) {
      inAction = true
    } else if (ANY_HEADING.test(line)) {
      inAction = false
    }
    if (inAction && !ACTION_HEADING.test(line)) action.push(line)
    else if (!inAction) rest.push(line)
  }
  return { action: action.join('\n').trim(), rest: rest.join('\n').trim() }
}
